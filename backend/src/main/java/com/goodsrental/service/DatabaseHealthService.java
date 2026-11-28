package com.goodsrental.service;

import com.goodsrental.dto.DatabaseHealthDto;
import org.bson.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DatabaseHealthService {

    private static final Logger log = LoggerFactory.getLogger(DatabaseHealthService.class);

    private final MongoTemplate mongoTemplate;

    private static final List<String> EXPECTED_COLLECTIONS = List.of(
            "users",
            "customers",
            "equipment_categories",
            "goods",
            "rentals",
            "rental_items",
            "returns",
            "return_items",
            "maintenance_records"
    );

    public DatabaseHealthService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public DatabaseHealthDto checkDatabaseHealth() {
        String dbName = "goods_rental_db";
        String productName = "MongoDB Atlas";
        String productVersion = "UNKNOWN";
        boolean connected = false;
        Map<String, Long> collectionRowCounts = new LinkedHashMap<>();

        try {
            dbName = mongoTemplate.getDb().getName();

            // Run buildInfo to check connectivity and retrieve MongoDB version
            Document buildInfo = mongoTemplate.getDb().runCommand(new Document("buildInfo", 1));
            connected = true;
            productVersion = buildInfo.getString("version");

            for (String col : EXPECTED_COLLECTIONS) {
                try {
                    long count = mongoTemplate.getCollection(col).countDocuments();
                    collectionRowCounts.put(col, count);
                } catch (Exception ex) {
                    collectionRowCounts.put(col, 0L);
                }
            }

            return new DatabaseHealthDto(
                    "UP",
                    productName,
                    productVersion,
                    dbName,
                    connected,
                    collectionRowCounts
            );
        } catch (Exception ex) {
            log.error("MongoDB connection check returned offline: {}", ex.getMessage(), ex);
            return new DatabaseHealthDto(
                    "DOWN",
                    productName,
                    productVersion,
                    dbName,
                    false,
                    collectionRowCounts
            );
        }
    }
}
