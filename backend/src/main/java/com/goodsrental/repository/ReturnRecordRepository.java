package com.goodsrental.repository;

import com.goodsrental.model.ReturnRecord;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReturnRecordRepository extends MongoRepository<ReturnRecord, String> {
    List<ReturnRecord> findByRentalCode(String rentalCode);
    List<ReturnRecord> findAllByOrderByCreatedAtDesc();
}
