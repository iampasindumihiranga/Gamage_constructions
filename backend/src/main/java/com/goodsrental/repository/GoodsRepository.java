package com.goodsrental.repository;

import com.goodsrental.model.Goods;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GoodsRepository extends MongoRepository<Goods, String> {
    Optional<Goods> findByItemCode(String itemCode);
    boolean existsByItemCode(String itemCode);
    List<Goods> findByCategory(String category);
}
