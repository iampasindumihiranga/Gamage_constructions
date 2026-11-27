package com.goodsrental.service;

import com.goodsrental.exception.ResourceNotFoundException;
import com.goodsrental.model.Goods;
import com.goodsrental.model.SubCategory;
import com.goodsrental.repository.GoodsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GoodsService {

    private static final Logger log = LoggerFactory.getLogger(GoodsService.class);

    private final GoodsRepository goodsRepository;
    private final Map<String, Goods> cache = new ConcurrentHashMap<>();

    public GoodsService(GoodsRepository goodsRepository) {
        this.goodsRepository = goodsRepository;
    }

    public List<Goods> getAllGoods() {
        try {
            List<Goods> list = goodsRepository.findAll();
            for (Goods g : list) {
                if (g.getItemCode() != null) {
                    cache.put(g.getItemCode(), g);
                }
            }
            return list;
        } catch (Exception ex) {
            log.warn("Database unavailable for getAllGoods, using active cache: {}", ex.getMessage());
            return new ArrayList<>(cache.values());
        }
    }

    public Goods getGoodsByIdOrCode(String idOrCode) {
        try {
            Optional<Goods> byId = goodsRepository.findById(idOrCode);
            if (byId.isPresent()) {
                return byId.get();
            }
            Optional<Goods> byCode = goodsRepository.findByItemCode(idOrCode);
            if (byCode.isPresent()) {
                return byCode.get();
            }
        } catch (Exception ex) {
            log.warn("Database lookup failed for '{}', falling back to cache: {}", idOrCode, ex.getMessage());
        }

        for (Goods g : cache.values()) {
            if (idOrCode.equals(g.getId()) || idOrCode.equalsIgnoreCase(g.getItemCode())) {
                return g;
            }
        }
        throw new ResourceNotFoundException("Equipment not found with identifier: " + idOrCode);
    }

    public Goods createGoods(Goods goods) {
        if (goods.getItemCode() == null || goods.getItemCode().trim().isEmpty()) {
            goods.setItemCode(generateNextItemCode());
        }
        if (goods.getId() == null || goods.getId().trim().isEmpty()) {
            goods.setId("goods-" + System.currentTimeMillis());
        }
        if (goods.getCategory() == null || goods.getCategory().trim().isEmpty()) {
            goods.setCategory("General Equipment");
        }

        int total = Math.max(0, goods.getTotalQuantity());
        int avail = goods.getAvailableQuantity() > 0 ? Math.min(total, goods.getAvailableQuantity()) : total;
        goods.setTotalQuantity(total);
        goods.setAvailableQuantity(avail);
        goods.setRentedQuantity(Math.max(0, goods.getRentedQuantity()));
        goods.setUnderMaintenanceQuantity(Math.max(0, goods.getUnderMaintenanceQuantity()));

        if (goods.getSubCategories() == null || goods.getSubCategories().isEmpty()) {
            List<SubCategory> subs = new ArrayList<>();
            subs.add(new SubCategory("sub-" + goods.getItemCode() + "-std", "Standard", avail, total, 0));
            goods.setSubCategories(subs);
        }

        if (goods.getCreatedAt() == null) {
            goods.setCreatedAt(LocalDateTime.now());
        }
        goods.setUpdatedAt(LocalDateTime.now());

        cache.put(goods.getItemCode(), goods);

        try {
            Goods saved = goodsRepository.save(goods);
            cache.put(saved.getItemCode(), saved);
            return saved;
        } catch (Exception ex) {
            log.warn("Database unavailable during createGoods, saved in memory: {}", ex.getMessage());
            return goods;
        }
    }

    public Goods updateGoods(String idOrCode, Goods updatedFields) {
        Goods existing = getGoodsByIdOrCode(idOrCode);

        if (updatedFields.getItemName() != null) existing.setItemName(updatedFields.getItemName());
        if (updatedFields.getCategory() != null) existing.setCategory(updatedFields.getCategory());
        if (updatedFields.getBrand() != null) existing.setBrand(updatedFields.getBrand());
        if (updatedFields.getModelNumber() != null) existing.setModelNumber(updatedFields.getModelNumber());
        if (updatedFields.getSerialNumber() != null) existing.setSerialNumber(updatedFields.getSerialNumber());
        if (updatedFields.getDescription() != null) existing.setDescription(updatedFields.getDescription());
        if (updatedFields.getImageUrl() != null) existing.setImageUrl(updatedFields.getImageUrl());

        if (updatedFields.getTotalQuantity() >= 0) {
            existing.setTotalQuantity(updatedFields.getTotalQuantity());
        }
        if (updatedFields.getAvailableQuantity() >= 0) {
            existing.setAvailableQuantity(Math.min(existing.getTotalQuantity(), updatedFields.getAvailableQuantity()));
        }
        if (updatedFields.getSubCategories() != null && !updatedFields.getSubCategories().isEmpty()) {
            existing.setSubCategories(updatedFields.getSubCategories());
        }

        existing.setUpdatedAt(LocalDateTime.now());
        cache.put(existing.getItemCode(), existing);

        try {
            return goodsRepository.save(existing);
        } catch (Exception ex) {
            log.warn("Database unavailable during updateGoods: {}", ex.getMessage());
            return existing;
        }
    }

    public Goods addStock(String idOrCode, int additionalQty) {
        if (additionalQty <= 0) {
            return getGoodsByIdOrCode(idOrCode);
        }
        Goods existing = getGoodsByIdOrCode(idOrCode);
        existing.setTotalQuantity(existing.getTotalQuantity() + additionalQty);
        existing.setAvailableQuantity(existing.getAvailableQuantity() + additionalQty);

        if (existing.getSubCategories() != null) {
            for (SubCategory sub : existing.getSubCategories()) {
                sub.setTotalQuantity(sub.getTotalQuantity() + additionalQty);
                sub.setAvailableQuantity(sub.getAvailableQuantity() + additionalQty);
                break;
            }
        }

        existing.setUpdatedAt(LocalDateTime.now());
        cache.put(existing.getItemCode(), existing);

        try {
            return goodsRepository.save(existing);
        } catch (Exception ex) {
            log.warn("Database unavailable during addStock: {}", ex.getMessage());
            return existing;
        }
    }

    public void deleteGoods(String idOrCode) {
        Goods existing = getGoodsByIdOrCode(idOrCode);
        if (existing.getRentedQuantity() > 0) {
            throw new IllegalStateException("Cannot delete equipment: " + existing.getRentedQuantity() + " unit(s) are currently rented out!");
        }
        cache.remove(existing.getItemCode());
        try {
            goodsRepository.delete(existing);
        } catch (Exception ex) {
            log.warn("Database unavailable during deleteGoods: {}", ex.getMessage());
        }
    }

    public synchronized String generateNextItemCode() {
        int maxNum = 0;
        List<Goods> all = getAllGoods();
        for (Goods g : all) {
            if (g.getItemCode() != null) {
                String digits = g.getItemCode().replaceAll("\\D+", "");
                if (!digits.isEmpty()) {
                    try {
                        int val = Integer.parseInt(digits);
                        if (val > maxNum) {
                            maxNum = val;
                        }
                    } catch (NumberFormatException ignored) {
                    }
                }
            }
        }
        return String.format("EQ-%03d", maxNum + 1);
    }
}
