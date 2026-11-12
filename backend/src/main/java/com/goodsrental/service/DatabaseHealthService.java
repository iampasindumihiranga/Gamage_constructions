package com.goodsrental.service;

import com.goodsrental.dto.DatabaseHealthDto;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class DatabaseHealthService {

    private static final Logger log = LoggerFactory.getLogger(DatabaseHealthService.class);

    private final JdbcTemplate jdbcTemplate;
    private final DataSource dataSource;

    private static final List<String> EXPECTED_TABLES = List.of(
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

    public DatabaseHealthService(JdbcTemplate jdbcTemplate, DataSource dataSource) {
        this.jdbcTemplate = jdbcTemplate;
        this.dataSource = dataSource;
    }

    public DatabaseHealthDto checkDatabaseHealth() {
        String dbName = "UNKNOWN";
        String productName = "MySQL";
        String productVersion = "UNKNOWN";
        boolean connected = false;
        Map<String, Long> tableRowCounts = new LinkedHashMap<>();

        try (Connection connection = dataSource.getConnection()) {
            connected = !connection.isClosed();
            DatabaseMetaData metaData = connection.getMetaData();
            productName = metaData.getDatabaseProductName();
            productVersion = metaData.getDatabaseProductVersion();
            dbName = connection.getCatalog();

            // Verify each expected table exists and query its row count using parameterized table lookup
            for (String table : EXPECTED_TABLES) {
                try {
                    // Safe execution of row count on verified table name list
                    Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM `" + table + "`", Long.class);
                    tableRowCounts.put(table, count != null ? count : 0L);
                } catch (Exception ex) {
                    log.warn("Table '{}' check failed: {}", table, ex.getMessage());
                    tableRowCounts.put(table, -1L); // -1 indicates table missing or query error
                }
            }

            return new DatabaseHealthDto(
                    "UP",
                    productName,
                    productVersion,
                    dbName,
                    connected,
                    tableRowCounts
            );
        } catch (Exception ex) {
            log.error("Database connection failure during health check: {}", ex.getMessage());
            return new DatabaseHealthDto(
                    "DOWN",
                    productName,
                    productVersion,
                    dbName,
                    false,
                    tableRowCounts
            );
        }
    }
}
