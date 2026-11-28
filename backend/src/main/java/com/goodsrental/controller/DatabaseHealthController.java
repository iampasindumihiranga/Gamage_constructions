package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.dto.DatabaseHealthDto;
import com.goodsrental.service.DatabaseHealthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/health", "/health"})
public class DatabaseHealthController {

    private final DatabaseHealthService databaseHealthService;

    public DatabaseHealthController(DatabaseHealthService databaseHealthService) {
        this.databaseHealthService = databaseHealthService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<DatabaseHealthDto>> getHealthStatus() {
        DatabaseHealthDto health = databaseHealthService.checkDatabaseHealth();
        if (health.isConnected()) {
            return ResponseEntity.ok(ApiResponse.success("Database connection is healthy and verified", health));
        } else {
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.error("Database connection failed or service unavailable", health));
        }
    }

    @GetMapping("/ping")
    public ResponseEntity<ApiResponse<String>> ping() {
        return ResponseEntity.ok(ApiResponse.success("Goods Rental Management API is running", "PONG"));
    }
}
