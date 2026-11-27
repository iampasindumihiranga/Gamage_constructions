package com.goodsrental.service;

import com.goodsrental.model.ReturnRecord;
import com.goodsrental.repository.ReturnRecordRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ReturnRecordService {

    private static final Logger log = LoggerFactory.getLogger(ReturnRecordService.class);

    private final ReturnRecordRepository returnRecordRepository;
    private final Map<String, ReturnRecord> cache = new ConcurrentHashMap<>();

    public ReturnRecordService(ReturnRecordRepository returnRecordRepository) {
        this.returnRecordRepository = returnRecordRepository;
    }

    public List<ReturnRecord> getAllReturns() {
        try {
            List<ReturnRecord> list = returnRecordRepository.findAllByOrderByCreatedAtDesc();
            for (ReturnRecord r : list) {
                if (r.getId() != null) {
                    cache.put(r.getId(), r);
                }
            }
            return list;
        } catch (Exception ex) {
            log.warn("Database unavailable for getAllReturns, using active cache: {}", ex.getMessage());
            List<ReturnRecord> cached = new ArrayList<>(cache.values());
            cached.sort((a, b) -> {
                if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                return b.getCreatedAt().compareTo(a.getCreatedAt());
            });
            return cached;
        }
    }

    public ReturnRecord createReturn(ReturnRecord returnRecord) {
        if (returnRecord.getId() == null || returnRecord.getId().trim().isEmpty()) {
            returnRecord.setId("ret-" + System.currentTimeMillis());
        }
        if (returnRecord.getCreatedAt() == null) {
            returnRecord.setCreatedAt(LocalDateTime.now());
        }
        cache.put(returnRecord.getId(), returnRecord);
        try {
            return returnRecordRepository.save(returnRecord);
        } catch (Exception ex) {
            log.warn("Database unavailable saving returnRecord: {}", ex.getMessage());
            return returnRecord;
        }
    }
}
