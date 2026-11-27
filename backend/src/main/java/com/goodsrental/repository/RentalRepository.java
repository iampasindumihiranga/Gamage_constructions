package com.goodsrental.repository;

import com.goodsrental.model.Rental;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RentalRepository extends MongoRepository<Rental, String> {
    Optional<Rental> findByRentalCode(String rentalCode);
    boolean existsByRentalCode(String rentalCode);
    List<Rental> findByCustomerCode(String customerCode);
    List<Rental> findByRentalStatus(String rentalStatus);
}
