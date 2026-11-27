package com.goodsrental.service;

import com.goodsrental.dto.ReturnRequest;
import com.goodsrental.exception.ResourceNotFoundException;
import com.goodsrental.model.*;
import com.goodsrental.repository.GoodsRepository;
import com.goodsrental.repository.RentalRepository;
import com.goodsrental.repository.ReturnRecordRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RentalService {

    private static final Logger log = LoggerFactory.getLogger(RentalService.class);

    private final RentalRepository rentalRepository;
    private final GoodsRepository goodsRepository;
    private final ReturnRecordRepository returnRecordRepository;
    private final GoodsService goodsService;

    private final Map<String, Rental> cache = new ConcurrentHashMap<>();

    public RentalService(RentalRepository rentalRepository,
                         GoodsRepository goodsRepository,
                         ReturnRecordRepository returnRecordRepository,
                         GoodsService goodsService) {
        this.rentalRepository = rentalRepository;
        this.goodsRepository = goodsRepository;
        this.returnRecordRepository = returnRecordRepository;
        this.goodsService = goodsService;
    }

    public List<Rental> getAllRentals() {
        try {
            List<Rental> list = rentalRepository.findAll();
            for (Rental r : list) {
                if (r.getRentalCode() != null) {
                    cache.put(r.getRentalCode(), r);
                }
            }
            return list;
        } catch (Exception ex) {
            log.warn("Database unavailable for getAllRentals, using active cache: {}", ex.getMessage());
            return new ArrayList<>(cache.values());
        }
    }

    public Rental getRentalByIdOrCode(String idOrCode) {
        try {
            Optional<Rental> byId = rentalRepository.findById(idOrCode);
            if (byId.isPresent()) {
                return byId.get();
            }
            Optional<Rental> byCode = rentalRepository.findByRentalCode(idOrCode);
            if (byCode.isPresent()) {
                return byCode.get();
            }
        } catch (Exception ex) {
            log.warn("Database lookup failed for rental '{}', using cache: {}", idOrCode, ex.getMessage());
        }

        for (Rental r : cache.values()) {
            if (idOrCode.equals(r.getId()) || idOrCode.equalsIgnoreCase(r.getRentalCode())) {
                return r;
            }
        }
        throw new ResourceNotFoundException("Rental agreement not found with identifier: " + idOrCode);
    }

    public Rental createRental(Rental rental) {
        if (rental.getRentalCode() == null || rental.getRentalCode().trim().isEmpty()) {
            rental.setRentalCode(generateNextRentalCode());
        }
        if (rental.getId() == null || rental.getId().trim().isEmpty()) {
            rental.setId("rnt-" + System.currentTimeMillis());
        }
        if (rental.getRentalStatus() == null || rental.getRentalStatus().trim().isEmpty()) {
            rental.setRentalStatus("ACTIVE");
        }
        if (rental.getRentalDate() == null || rental.getRentalDate().trim().isEmpty()) {
            rental.setRentalDate(LocalDate.now().toString());
        }
        if (rental.getCreatedAt() == null) {
            rental.setCreatedAt(LocalDateTime.now());
        }
        rental.setUpdatedAt(LocalDateTime.now());

        // Deduct inventory for each rented item
        if (rental.getItems() != null) {
            for (RentalItem item : rental.getItems()) {
                if (item.getQuantity() <= 0) continue;
                try {
                    Goods g = goodsService.getGoodsByIdOrCode(item.getItemCode());
                    int deduct = item.getQuantity();
                    g.setAvailableQuantity(Math.max(0, g.getAvailableQuantity() - deduct));
                    g.setRentedQuantity(g.getRentedQuantity() + deduct);

                    if (g.getSubCategories() != null) {
                        for (SubCategory sub : g.getSubCategories()) {
                            if (item.getSubCategory() != null && item.getSubCategory().equalsIgnoreCase(sub.getName())) {
                                sub.setAvailableQuantity(Math.max(0, sub.getAvailableQuantity() - deduct));
                                sub.setRentedQuantity(sub.getRentedQuantity() + deduct);
                            }
                        }
                    }
                    goodsService.updateGoods(g.getItemCode(), g);
                } catch (Exception ex) {
                    log.warn("Failed to deduct inventory for {}: {}", item.getItemCode(), ex.getMessage());
                }
            }
        }

        cache.put(rental.getRentalCode(), rental);

        try {
            Rental saved = rentalRepository.save(rental);
            cache.put(saved.getRentalCode(), saved);
            return saved;
        } catch (Exception ex) {
            log.warn("Database unavailable during createRental, saved in memory: {}", ex.getMessage());
            return rental;
        }
    }

    public void deleteRental(String idOrCode) {
        Rental rental = getRentalByIdOrCode(idOrCode);

        // Restore unreturned units back to inventory
        if (rental.getItems() != null) {
            for (RentalItem item : rental.getItems()) {
                int unreturned = item.getQuantity() - item.getReturnedQuantity();
                if (unreturned > 0) {
                    try {
                        Goods g = goodsService.getGoodsByIdOrCode(item.getItemCode());
                        g.setAvailableQuantity(g.getAvailableQuantity() + unreturned);
                        g.setRentedQuantity(Math.max(0, g.getRentedQuantity() - unreturned));

                        if (g.getSubCategories() != null) {
                            for (SubCategory sub : g.getSubCategories()) {
                                if (item.getSubCategory() != null && item.getSubCategory().equalsIgnoreCase(sub.getName())) {
                                    sub.setAvailableQuantity(sub.getAvailableQuantity() + unreturned);
                                    sub.setRentedQuantity(Math.max(0, sub.getRentedQuantity() - unreturned));
                                }
                            }
                        }
                        goodsService.updateGoods(g.getItemCode(), g);
                    } catch (Exception ex) {
                        log.warn("Failed to restore inventory for {}: {}", item.getItemCode(), ex.getMessage());
                    }
                }
            }
        }

        cache.remove(rental.getRentalCode());

        try {
            rentalRepository.delete(rental);
        } catch (Exception ex) {
            log.warn("Database unavailable during deleteRental: {}", ex.getMessage());
        }
    }

    public Rental updateRentalStatus(String idOrCode, String status) {
        Rental rental = getRentalByIdOrCode(idOrCode);
        rental.setRentalStatus(status);
        rental.setUpdatedAt(LocalDateTime.now());
        cache.put(rental.getRentalCode(), rental);

        try {
            return rentalRepository.save(rental);
        } catch (Exception ex) {
            log.warn("Database unavailable during updateRentalStatus: {}", ex.getMessage());
            return rental;
        }
    }

    public ReturnRecord returnItems(String rentalCode, ReturnRequest req) {
        Rental rental = getRentalByIdOrCode(rentalCode);

        RentalItem targetItem = null;
        if (rental.getItems() != null) {
            for (RentalItem item : rental.getItems()) {
                boolean matchItem = item.getItemCode().equalsIgnoreCase(req.getItemCode());
                boolean matchSub = req.getSubCategory() == null || req.getSubCategory().isEmpty() ||
                        (item.getSubCategory() != null && item.getSubCategory().equalsIgnoreCase(req.getSubCategory()));
                if (matchItem && matchSub) {
                    targetItem = item;
                    break;
                }
            }
        }

        if (targetItem == null) {
            throw new ResourceNotFoundException("Borrowed item " + req.getItemCode() + " not found on rental agreement: " + rentalCode);
        }

        int requestedQty = Math.max(1, req.getQuantityReturning());
        int remaining = targetItem.getQuantity() - targetItem.getReturnedQuantity();
        int actualReturnQty = Math.min(requestedQty, remaining);

        if (actualReturnQty <= 0) {
            throw new IllegalStateException("All units of this tool are already returned.");
        }

        targetItem.setReturnedQuantity(targetItem.getReturnedQuantity() + actualReturnQty);

        boolean allReturned = true;
        for (RentalItem itm : rental.getItems()) {
            if (itm.getReturnedQuantity() < itm.getQuantity()) {
                allReturned = false;
                break;
            }
        }

        rental.setRentalStatus(allReturned ? "CLOSED" : "PARTIALLY_RETURNED");
        if (allReturned) {
            rental.setActualReturnDate(LocalDate.now().toString());
        }
        rental.setUpdatedAt(LocalDateTime.now());
        cache.put(rental.getRentalCode(), rental);

        try {
            rentalRepository.save(rental);
        } catch (Exception ex) {
            log.warn("Database unavailable saving rental on return: {}", ex.getMessage());
        }

        // Update goods inventory
        try {
            Goods g = goodsService.getGoodsByIdOrCode(targetItem.getItemCode());
            g.setRentedQuantity(Math.max(0, g.getRentedQuantity() - actualReturnQty));

            boolean isGood = req.getCondition() == null || "GOOD".equalsIgnoreCase(req.getCondition());
            if (isGood) {
                g.setAvailableQuantity(g.getAvailableQuantity() + actualReturnQty);
            } else {
                g.setUnderMaintenanceQuantity(g.getUnderMaintenanceQuantity() + actualReturnQty);
            }

            if (g.getSubCategories() != null) {
                for (SubCategory sub : g.getSubCategories()) {
                    if (targetItem.getSubCategory() != null && targetItem.getSubCategory().equalsIgnoreCase(sub.getName())) {
                        sub.setRentedQuantity(Math.max(0, sub.getRentedQuantity() - actualReturnQty));
                        if (isGood) {
                            sub.setAvailableQuantity(sub.getAvailableQuantity() + actualReturnQty);
                        }
                    }
                }
            }
            goodsService.updateGoods(g.getItemCode(), g);
        } catch (Exception ex) {
            log.warn("Failed to update goods inventory on return: {}", ex.getMessage());
        }

        // Calculate days borrowed
        int days = 1;
        try {
            if (rental.getRentalDate() != null) {
                String dStr = rental.getRentalDate().split("T")[0].split(" ")[0];
                LocalDate start = LocalDate.parse(dStr);
                LocalDate end = LocalDate.now();
                long diff = ChronoUnit.DAYS.between(start, end);
                days = (int) Math.max(1, diff);
            }
        } catch (Exception ignored) {
        }

        ReturnRecord returnRecord = new ReturnRecord();
        returnRecord.setId("ret-" + System.currentTimeMillis());
        returnRecord.setReturnCode("RET-" + System.currentTimeMillis() % 1000000);
        returnRecord.setRentalCode(rental.getRentalCode());
        returnRecord.setCustomerName(rental.getCustomerName());
        returnRecord.setCustomerPhone(rental.getCustomerPhone());
        returnRecord.setItemCode(targetItem.getItemCode());
        returnRecord.setItemName(targetItem.getItemName());
        returnRecord.setSubCategory(targetItem.getSubCategory());
        returnRecord.setQuantityReturned(actualReturnQty);
        returnRecord.setBorrowedDate(rental.getRentalDate());
        returnRecord.setReturnDate(LocalDate.now().toString());
        returnRecord.setDaysCount(days);
        returnRecord.setItemCondition(req.getCondition() != null ? req.getCondition() : "GOOD");
        returnRecord.setRemarks(req.getRemarks());
        returnRecord.setCreatedAt(LocalDateTime.now());

        try {
            return returnRecordRepository.save(returnRecord);
        } catch (Exception ex) {
            log.warn("Database unavailable saving returnRecord: {}", ex.getMessage());
            return returnRecord;
        }
    }

    public synchronized String generateNextRentalCode() {
        int maxVal = -1;
        List<Rental> all = getAllRentals();
        for (Rental r : all) {
            String code = r.getRentalCode();
            if (code != null) {
                try {
                    int val = Integer.parseInt(code.trim());
                    if (val > maxVal) {
                        maxVal = val;
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return String.valueOf(maxVal + 1);
    }
}
