package com.goodsrental;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class DatabaseTestController {

    private final MongoTemplate mongoTemplate;

    public DatabaseTestController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping("/api/test-db")
    public Map<String, Object> testDatabase() {
        Map<String, Object> result = new LinkedHashMap<>();
        try {
            Document buildInfo = mongoTemplate.getDb().runCommand(new Document("buildInfo", 1));
            result.put("status", "UP");
            result.put("type", "MongoDB Atlas");
            result.put("databaseName", mongoTemplate.getDb().getName());
            result.put("version", buildInfo.get("version"));
        } catch (Exception ex) {
            result.put("status", "DOWN");
            result.put("type", "MongoDB Atlas");
            result.put("error", ex.getMessage());
        }
        return result;
    }
}
