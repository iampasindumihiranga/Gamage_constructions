package com.goodsrental.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.repository.config.EnableMongoRepositories;

@Configuration
@EnableMongoRepositories(basePackages = "com.goodsrental.repository")
@EnableMongoAuditing
public class DatabaseConfig {
    // Spring Boot auto-configures MongoDatabaseFactory and MongoTemplate
    // from the spring.data.mongodb.uri property.
}
