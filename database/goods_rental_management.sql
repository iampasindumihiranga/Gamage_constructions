-- ==============================================================================
-- Gamage Goods Rental Management System - Database Schema DDL & Seed Script
-- Target Database: MySQL 8.0+
-- Database Name: goods_rental_management
-- Description: Complete Relational Schema for Single-Shop Construction Tools &
--              Machinery Rental Operations in Sri Lanka.
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `goods_rental_DB`
    DEFAULT CHARACTER SET utf8mb4;

USE `goods_rental_DB`;

-- Enforce strict SQL mode and disable foreign key checks during setup
SET FOREIGN_KEY_CHECKS = 0;
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Drop existing views and tables in reverse dependency order
DROP VIEW IF EXISTS `vw_active_rental_items`;
DROP VIEW IF EXISTS `vw_rental_balances`;
DROP VIEW IF EXISTS `vw_overdue_rentals`;
DROP VIEW IF EXISTS `vw_goods_inventory_summary`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `maintenance_records`;
DROP TABLE IF EXISTS `return_items`;
DROP TABLE IF EXISTS `returns`;
DROP TABLE IF EXISTS `rental_items`;
DROP TABLE IF EXISTS `rentals`;
DROP TABLE IF EXISTS `goods`;
DROP TABLE IF EXISTS `equipment_categories`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------------------------
-- Table 1: users
-- Description: Stores system accounts for internal administrative and counter staff.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal surrogate primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Universally unique identifier for distributed/offline sync',
    `user_code` VARCHAR(30) NOT NULL COMMENT 'Human-readable staff ID (e.g., USR-001)',
    `username` VARCHAR(50) NOT NULL COMMENT 'Unique login username',
    `password_hash` VARCHAR(255) NOT NULL COMMENT 'BCrypt/Argon2 password hash',
    `full_name` VARCHAR(100) NOT NULL COMMENT 'Full legal name of the staff member',
    `email` VARCHAR(100) NOT NULL COMMENT 'Staff email address',
    `phone` VARCHAR(20) NULL COMMENT 'Contact phone number',
    `role` ENUM('ADMIN', 'MANAGER', 'STAFF') NOT NULL DEFAULT 'STAFF' COMMENT 'Access control role',
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Account status',
    `last_login_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'Timestamp of most recent successful login',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Optimistic concurrency counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag (0=active, 1=deleted)',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Auto-updated modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_users_uuid` (`uuid`),
    UNIQUE KEY `uk_users_code` (`user_code`),
    UNIQUE KEY `uk_users_username` (`username`),
    UNIQUE KEY `uk_users_email` (`email`),
    KEY `idx_users_role` (`role`),
    KEY `idx_users_status` (`status`),
    KEY `idx_users_sync` (`updated_at`, `is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Internal staff and admin user accounts';

-- ------------------------------------------------------------------------------
-- Table 2: customers
-- Description: Stores individual customers, contractors, and corporate client profiles.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal surrogate primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `customer_code` VARCHAR(30) NOT NULL COMMENT 'Unique formatted identifier (e.g., CUST-1001)',
    `customer_type` ENUM('INDIVIDUAL', 'CONTRACTOR', 'CORPORATE') NOT NULL DEFAULT 'INDIVIDUAL' COMMENT 'Customer classification',
    `first_name` VARCHAR(100) NOT NULL COMMENT 'First name or contact person given name',
    `last_name` VARCHAR(100) NULL COMMENT 'Last name / surname',
    `business_name` VARCHAR(150) NULL COMMENT 'Registered business/contractor name if applicable',
    `nic_or_brn` VARCHAR(50) NULL COMMENT 'Sri Lankan National Identity Card (NIC) or Business Reg Number (BRN)',
    `phone_primary` VARCHAR(20) NOT NULL COMMENT 'Primary contact number (mobile/landline)',
    `phone_secondary` VARCHAR(20) NULL COMMENT 'Secondary/emergency contact number',
    `email` VARCHAR(100) NULL COMMENT 'Contact email address',
    `address_line1` VARCHAR(150) NOT NULL COMMENT 'Street address line 1',
    `address_line2` VARCHAR(150) NULL COMMENT 'Street address line 2',
    `city` VARCHAR(100) NOT NULL COMMENT 'City / Town in Sri Lanka',
    `district` VARCHAR(50) NULL COMMENT 'Administrative district (optional)',
    `postal_code` VARCHAR(10) NULL COMMENT 'Postal code',
    `status` ENUM('ACTIVE', 'SUSPENDED', 'BLACKLISTED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Customer standing status',
    `notes` TEXT NULL COMMENT 'Special credit terms, reliability notes, or instructions',
    `created_by_user_id` BIGINT UNSIGNED NULL DEFAULT 1 COMMENT 'Staff member who registered the customer',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag to preserve rental history',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Auto-updated modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_customers_uuid` (`uuid`),
    UNIQUE KEY `uk_customers_code` (`customer_code`),
    KEY `idx_customers_nic_brn` (`nic_or_brn`),
    KEY `idx_customers_phone_primary` (`phone_primary`),
    KEY `idx_customers_type` (`customer_type`),
    KEY `idx_customers_status` (`status`),
    KEY `idx_customers_sync` (`updated_at`, `is_deleted`),
    CONSTRAINT `fk_customers_created_by` FOREIGN KEY (`created_by_user_id`)
        REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Rental customers and contractors';

-- ------------------------------------------------------------------------------
-- Table 3: equipment_categories
-- Description: Equipment classification groups (e.g., Concrete, Compaction, Power, Cutting).
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `equipment_categories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `category_code` VARCHAR(30) NOT NULL COMMENT 'Unique code (e.g., CAT-CONC)',
    `category_name` VARCHAR(100) NOT NULL COMMENT 'Category display name',
    `description` TEXT NULL COMMENT 'Category scope and details',
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Category active status',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_categories_uuid` (`uuid`),
    UNIQUE KEY `uk_categories_code` (`category_code`),
    UNIQUE KEY `uk_categories_name` (`category_name`),
    KEY `idx_categories_status` (`status`),
    KEY `idx_categories_sync` (`updated_at`, `is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Categories for construction equipment';

-- ------------------------------------------------------------------------------
-- Table 4: goods
-- Description: Machinery, tools, and construction goods available for rental.
--              Includes image URLs, sub-categories variations, and quantities.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `goods` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `category_id` BIGINT UNSIGNED NULL COMMENT 'Foreign key to equipment category',
    `item_code` VARCHAR(50) NOT NULL COMMENT 'SKU or unique inventory asset code (e.g., EQ-MIX-001)',
    `item_name` VARCHAR(150) NOT NULL COMMENT 'Standard name of the machinery/tool',
    `brand` VARCHAR(100) NULL COMMENT 'Manufacturer/brand name (e.g., Honda, Bosch, Robin)',
    `model_number` VARCHAR(100) NULL COMMENT 'Equipment model number',
    `serial_number` VARCHAR(100) NULL COMMENT 'Factory serial number or chassis identifier',
    `description` TEXT NULL COMMENT 'Specifications and operating instructions',
    `image_url` VARCHAR(500) NULL COMMENT 'Equipment photo URL or asset link',
    `total_quantity` INT NOT NULL DEFAULT 0 COMMENT 'Total fleet physical stock owned',
    `available_quantity` INT NOT NULL DEFAULT 0 COMMENT 'Stock available in shop ready for rental',
    `rented_quantity` INT NOT NULL DEFAULT 0 COMMENT 'Stock currently dispatched to active rentals',
    `under_maintenance_quantity` INT NOT NULL DEFAULT 0 COMMENT 'Stock currently in repair or inspection',
    `sub_categories` JSON NULL COMMENT 'Sub-category variations with sizes and available counts',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_goods_uuid` (`uuid`),
    UNIQUE KEY `uk_goods_code` (`item_code`),
    KEY `idx_goods_category` (`category_id`),
    KEY `idx_goods_name` (`item_name`),
    KEY `idx_goods_avail_qty` (`available_quantity`),
    KEY `idx_goods_sync` (`updated_at`, `is_deleted`),

    CONSTRAINT `fk_goods_category` FOREIGN KEY (`category_id`)
        REFERENCES `equipment_categories` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    -- Constraints preventing negative stock quantities
    CONSTRAINT `chk_goods_total_qty` CHECK (`total_quantity` >= 0),
    CONSTRAINT `chk_goods_avail_qty` CHECK (`available_quantity` >= 0),
    CONSTRAINT `chk_goods_rented_qty` CHECK (`rented_quantity` >= 0),
    CONSTRAINT `chk_goods_maint_qty` CHECK (`under_maintenance_quantity` >= 0),
    CONSTRAINT `chk_goods_qty_balance` CHECK ((`available_quantity` + `rented_quantity` + `under_maintenance_quantity`) <= `total_quantity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Construction tools and equipment inventory';

-- ------------------------------------------------------------------------------
-- Table 5: rentals
-- Description: Master rental agreement header capturing customer, dispatch dates, and status.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `rentals` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `rental_code` VARCHAR(50) NOT NULL COMMENT 'Invoice/Order code (e.g., 0, 1, RNT-2026-0001)',
    `customer_id` BIGINT UNSIGNED NOT NULL COMMENT 'Renting customer foreign key',
    `handled_by_user_id` BIGINT UNSIGNED NULL DEFAULT 1 COMMENT 'Staff member who opened/issued the rental',
    `rental_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Date and time equipment was rented out',
    `expected_return_date` DATETIME NULL DEFAULT NULL COMMENT 'Agreed return date and time (optional for open-ended hire)',
    `actual_return_date` DATETIME NULL DEFAULT NULL COMMENT 'Date and time all items were fully returned',
    `rental_status` ENUM('ACTIVE', 'OVERDUE', 'PARTIALLY_RETURNED', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Lifecycle status of rental',
    `notes` TEXT NULL COMMENT 'Special instructions, site location, delivery details',
    `terms_and_conditions` TEXT NULL COMMENT 'Agreed rental terms snapshot',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag to ensure history is never lost',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_rentals_uuid` (`uuid`),
    UNIQUE KEY `uk_rentals_code` (`rental_code`),
    KEY `idx_rentals_customer` (`customer_id`),
    KEY `idx_rentals_user` (`handled_by_user_id`),
    KEY `idx_rentals_status` (`rental_status`),
    KEY `idx_rentals_date` (`rental_date`),
    KEY `idx_rentals_expected_return` (`expected_return_date`),
    KEY `idx_rentals_sync` (`updated_at`, `is_deleted`),

    CONSTRAINT `fk_rentals_customer` FOREIGN KEY (`customer_id`)
        REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_rentals_user` FOREIGN KEY (`handled_by_user_id`)
        REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    CONSTRAINT `chk_rentals_dates` CHECK (`expected_return_date` IS NULL OR `expected_return_date` >= `rental_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Rental agreements and order headers';

-- ------------------------------------------------------------------------------
-- Table 6: rental_items
-- Description: Individual equipment line items attached to a rental agreement.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `rental_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `rental_id` BIGINT UNSIGNED NOT NULL COMMENT 'Parent rental agreement foreign key',
    `goods_id` BIGINT UNSIGNED NOT NULL COMMENT 'Rented equipment foreign key',
    `sub_category` VARCHAR(100) NULL COMMENT 'Chosen size or sub-category variation',
    `quantity` INT NOT NULL COMMENT 'Quantity rented out',
    `returned_quantity` INT NOT NULL DEFAULT 0 COMMENT 'Quantity returned so far',
    `item_notes` VARCHAR(255) NULL COMMENT 'Notes on physical accessories or accessories issued',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_rental_items_uuid` (`uuid`),
    KEY `idx_rental_items_rental` (`rental_id`),
    KEY `idx_rental_items_goods` (`goods_id`),
    KEY `idx_rental_items_sync` (`updated_at`),

    CONSTRAINT `fk_rental_items_rental` FOREIGN KEY (`rental_id`)
        REFERENCES `rentals` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_rental_items_goods` FOREIGN KEY (`goods_id`)
        REFERENCES `goods` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT `chk_rental_items_qty` CHECK (`quantity` > 0),
    CONSTRAINT `chk_rental_items_returned_qty` CHECK (`returned_quantity` >= 0 AND `returned_quantity` <= `quantity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Rental line items';

-- ------------------------------------------------------------------------------
-- Table 7: returns
-- Description: Records physical return events. Supports partial returns across
--              multiple dates for a single rental agreement.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `returns` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `return_code` VARCHAR(50) NOT NULL COMMENT 'Unique return note reference (e.g., RET-2026-0001)',
    `rental_id` BIGINT UNSIGNED NOT NULL COMMENT 'Parent rental agreement foreign key',
    `processed_by_user_id` BIGINT UNSIGNED NULL DEFAULT 1 COMMENT 'Staff member who inspected and received equipment',
    `return_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Date and time goods were physically received back',
    `remarks` TEXT NULL COMMENT 'Overall return condition and gate pass notes',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag to preserve return audit history',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_returns_uuid` (`uuid`),
    UNIQUE KEY `uk_returns_code` (`return_code`),
    KEY `idx_returns_rental` (`rental_id`),
    KEY `idx_returns_user` (`processed_by_user_id`),
    KEY `idx_returns_date` (`return_date`),
    KEY `idx_returns_sync` (`updated_at`, `is_deleted`),

    CONSTRAINT `fk_returns_rental` FOREIGN KEY (`rental_id`)
        REFERENCES `rentals` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_returns_user` FOREIGN KEY (`processed_by_user_id`)
        REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Equipment return transactions header';

-- ------------------------------------------------------------------------------
-- Table 8: return_items
-- Description: Line item breakdown for each return transaction. Records quantities,
--              rental duration in days, physical condition, and sub-category.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `return_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `return_id` BIGINT UNSIGNED NOT NULL COMMENT 'Parent return transaction foreign key',
    `rental_item_id` BIGINT UNSIGNED NOT NULL COMMENT 'Corresponding rental line item foreign key',
    `goods_id` BIGINT UNSIGNED NOT NULL COMMENT 'Equipment returned foreign key',
    `sub_category` VARCHAR(100) NULL COMMENT 'Size / sub-category returned',
    `quantity_returned` INT NOT NULL COMMENT 'Number of units returned in this batch',
    `days_count` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Calculated duration in days tools were rented',
    `item_condition` ENUM('EXCELLENT', 'GOOD', 'MINOR_DAMAGE', 'MAJOR_DAMAGE', 'LOST') NOT NULL DEFAULT 'GOOD' COMMENT 'Condition upon return',
    `condition_notes` TEXT NULL COMMENT 'Detailed inspection notes',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_return_items_uuid` (`uuid`),
    KEY `idx_return_items_return` (`return_id`),
    KEY `idx_return_items_rental_item` (`rental_item_id`),
    KEY `idx_return_items_goods` (`goods_id`),
    KEY `idx_return_items_condition` (`item_condition`),
    KEY `idx_return_items_sync` (`updated_at`),

    CONSTRAINT `fk_return_items_return` FOREIGN KEY (`return_id`)
        REFERENCES `returns` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_return_items_rental_item` FOREIGN KEY (`rental_item_id`)
        REFERENCES `rental_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_return_items_goods` FOREIGN KEY (`goods_id`)
        REFERENCES `goods` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT `chk_return_items_qty` CHECK (`quantity_returned` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Detailed return item condition inspection breakdown';

-- ------------------------------------------------------------------------------
-- Table 9: maintenance_records
-- Description: Equipment servicing, preventive maintenance, and repair history.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `maintenance_records` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `maintenance_code` VARCHAR(50) NOT NULL COMMENT 'Service order reference (e.g., MNT-2026-0001)',
    `goods_id` BIGINT UNSIGNED NOT NULL COMMENT 'Equipment undergoing maintenance',
    `initiated_by_user_id` BIGINT UNSIGNED NULL DEFAULT 1 COMMENT 'Staff member who created service ticket',
    `maintenance_type` ENUM('PREVENTIVE', 'ROUTINE_SERVICE', 'REPAIR', 'INSPECTION') NOT NULL DEFAULT 'ROUTINE_SERVICE' COMMENT 'Maintenance classification',
    `start_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Maintenance start date',
    `completion_date` DATETIME NULL DEFAULT NULL COMMENT 'Date service was completed',
    `quantity_under_maintenance` INT NOT NULL DEFAULT 1 COMMENT 'Units sent for servicing',
    `issue_description` TEXT NOT NULL COMMENT 'Fault or routine service details',
    `resolution_notes` TEXT NULL COMMENT 'Summary of repairs and replacement parts fitted',
    `service_provider` VARCHAR(100) NULL COMMENT 'Internal workshop or external repair center',
    `cost` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'Maintenance expense in Sri Lankan Rupees (LKR)',
    `status` ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'SCRAPPED') NOT NULL DEFAULT 'IN_PROGRESS' COMMENT 'Current ticket status',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_maintenance_uuid` (`uuid`),
    UNIQUE KEY `uk_maintenance_code` (`maintenance_code`),
    KEY `idx_maintenance_goods` (`goods_id`),
    KEY `idx_maintenance_user` (`initiated_by_user_id`),
    KEY `idx_maintenance_status` (`status`),
    KEY `idx_maintenance_start_date` (`start_date`),
    KEY `idx_maintenance_sync` (`updated_at`, `is_deleted`),

    CONSTRAINT `fk_maintenance_goods` FOREIGN KEY (`goods_id`)
        REFERENCES `goods` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_maintenance_user` FOREIGN KEY (`initiated_by_user_id`)
        REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    CONSTRAINT `chk_maint_qty` CHECK (`quantity_under_maintenance` > 0),
    CONSTRAINT `chk_maint_cost` CHECK (`cost` >= 0.00),
    CONSTRAINT `chk_maint_dates` CHECK (`completion_date` IS NULL OR `completion_date` >= `start_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Equipment maintenance and servicing records';

-- ------------------------------------------------------------------------------
-- Database Views for Reporting & Business Logic
-- ------------------------------------------------------------------------------

-- ------------------------------------------------------------------------------
-- View 1: vw_overdue_rentals
-- Description: Identifies active or partially returned rentals where the expected return
--              deadline has passed, calculating days overdue and pending return items.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW `vw_overdue_rentals` AS
SELECT
    r.id AS rental_id,
    r.rental_code,
    r.rental_status,
    r.rental_date,
    r.expected_return_date,
    TIMESTAMPDIFF(DAY, r.expected_return_date, NOW()) AS days_overdue,
    c.id AS customer_id,
    c.customer_code,
    CASE
        WHEN c.customer_type = 'INDIVIDUAL' THEN TRIM(CONCAT(c.first_name, ' ', COALESCE(c.last_name, '')))
        ELSE COALESCE(c.business_name, TRIM(CONCAT(c.first_name, ' ', COALESCE(c.last_name, ''))))
    END AS customer_display_name,
    c.phone_primary AS customer_phone,
    c.district AS customer_district,
    u.full_name AS handled_by_staff,
    COALESCE(item_stats.total_rented_units, 0) AS total_rented_units,
    COALESCE(item_stats.total_returned_units, 0) AS total_returned_units,
    (COALESCE(item_stats.total_rented_units, 0) - COALESCE(item_stats.total_returned_units, 0)) AS pending_return_units
FROM `rentals` r
INNER JOIN `customers` c ON r.customer_id = c.id
LEFT JOIN `users` u ON r.handled_by_user_id = u.id
LEFT JOIN (
    SELECT
        rental_id,
        SUM(quantity) AS total_rented_units,
        SUM(returned_quantity) AS total_returned_units
    FROM `rental_items`
    GROUP BY rental_id
) item_stats ON r.id = item_stats.rental_id
WHERE r.is_deleted = 0
  AND r.rental_status IN ('ACTIVE', 'PARTIALLY_RETURNED', 'OVERDUE')
  AND r.expected_return_date IS NOT NULL
  AND r.expected_return_date < NOW()
  AND (COALESCE(item_stats.total_rented_units, 0) - COALESCE(item_stats.total_returned_units, 0)) > 0;

-- ------------------------------------------------------------------------------
-- View 2: vw_goods_inventory_summary
-- Description: Current inventory status and stock utilization percentages.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW `vw_goods_inventory_summary` AS
SELECT
    g.id AS goods_id,
    g.item_code,
    g.item_name,
    cat.category_name,
    g.brand,
    g.model_number,
    g.image_url,
    g.total_quantity,
    g.available_quantity,
    g.rented_quantity,
    g.under_maintenance_quantity,
    ROUND(
        CASE
            WHEN g.total_quantity > 0 THEN (g.rented_quantity / g.total_quantity) * 100.0
            ELSE 0.00
        END, 2
    ) AS utilization_rate_percentage,
    g.sub_categories
FROM `goods` g
LEFT JOIN `equipment_categories` cat ON g.category_id = cat.id
WHERE g.is_deleted = 0;

-- ------------------------------------------------------------------------------
-- View 3: vw_active_rental_items
-- Description: Convenient view for querying currently active / pending rented items
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW `vw_active_rental_items` AS
SELECT
    r.id AS rental_id,
    r.rental_code,
    r.rental_date,
    r.rental_status,
    c.id AS customer_id,
    c.customer_code,
    COALESCE(c.business_name, TRIM(CONCAT(c.first_name, ' ', COALESCE(c.last_name, '')))) AS customer_name,
    c.phone_primary AS customer_phone,
    ri.id AS rental_item_id,
    g.id AS goods_id,
    g.item_code,
    g.item_name,
    ri.sub_category,
    ri.quantity AS rented_qty,
    ri.returned_quantity AS returned_qty,
    (ri.quantity - ri.returned_quantity) AS remaining_qty,
    DATEDIFF(CURRENT_DATE, DATE(r.rental_date)) AS days_borrowed
FROM `rentals` r
INNER JOIN `customers` c ON r.customer_id = c.id
INNER JOIN `rental_items` ri ON r.id = ri.rental_id
INNER JOIN `goods` g ON ri.goods_id = g.id
WHERE r.is_deleted = 0
  AND r.rental_status IN ('ACTIVE', 'PARTIALLY_RETURNED', 'OVERDUE')
  AND (ri.quantity - ri.returned_quantity) > 0;

-- ------------------------------------------------------------------------------
-- SEED DATA ACCORDING TO SYSTEM CONFIGURATION & DEFAULTS
-- ------------------------------------------------------------------------------

-- 1. Initial System Admin User (matches application.properties: admin / admin123)
-- BCrypt hash below corresponds to 'admin123'
INSERT INTO `users` (
    `id`, `uuid`, `user_code`, `username`, `password_hash`, `full_name`,
    `email`, `phone`, `role`, `status`
) VALUES (
    1,
    UUID(),
    'USR-001',
    'admin',
    '$2a$10$wT8KzV4vM3r7Q1hK2L9xue0vHjNfJcMvD3TzOq1bYvR8lK3.xYm5W',
    'Gamage Admin Staff',
    'admin@gamagegoods.lk',
    '077 123 4567',
    'ADMIN',
    'ACTIVE'
) ON DUPLICATE KEY UPDATE `username` = VALUES(`username`);

-- 2. Equipment Categories commonly hired in Sri Lankan construction
INSERT INTO `equipment_categories` (`id`, `category_code`, `category_name`, `description`) VALUES
(1, 'CAT-CONC', 'Concrete & Masonry', 'Concrete mixers, poker vibrators, screeds, power trowels and masonry tools'),
(2, 'CAT-EARTH', 'Earthmoving & Compaction', 'Plate compactors, tamping rammers, roller compactors and trenchers'),
(3, 'CAT-DEMO', 'Demolition & Breaking Tools', 'Heavy duty jackhammers, demolition breakers and rotary SDS drills'),
(4, 'CAT-CUT', 'Cutting & Bending Machinery', 'Rebar benders, rebar cutters, concrete road cutters and table brick saws'),
(5, 'CAT-ACCESS', 'Access & Scaffolding', 'Aluminium mobile scaffold towers, palanchi scaffolding sets and extension ladders'),
(6, 'CAT-POW', 'Power Generation & Lighting', 'Silent diesel generators, portable petrol generator units and floodlight masts'),
(7, 'CAT-PUMP', 'Dewatering & Water Pumps', 'Submersible mud pumps, trash pumps and petrol/diesel suction water pumps'),
(8, 'CAT-COMP', 'Air Compressors & Pneumatics', 'Portable diesel screw compressors and pneumatic breaker attachments')
ON DUPLICATE KEY UPDATE `category_name` = VALUES(`category_name`);

-- 3. Seed Construction Tools & Machinery Goods Catalog (12 System Equipment Items)
INSERT INTO `goods` (
    `id`, `category_id`, `item_code`, `item_name`, `brand`, `model_number`,
    `serial_number`, `description`, `image_url`, `total_quantity`, `available_quantity`,
    `rented_quantity`, `under_maintenance_quantity`, `sub_categories`
) VALUES
(1, 1, 'EQ-MIX-001', '1-Bag Concrete Mixer (Diesel Engine)', 'Tiger Mach', 'TM-400D', 'CM-2024-001',
 '400L batch capacity, heavy duty tilting drum powered by 6HP diesel engine.',
 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=600&q=80',
 8, 5, 3, 0,
 '[{"id":"sub-1-1","name":"400L Drum","availableQuantity":5,"totalQuantity":8,"rentedQuantity":3}]'),

(2, 1, 'EQ-VIB-001', 'Concrete Poker Vibrator (Petrol)', 'Honda', 'GX160-PV', 'PV-2024-012',
 '5.5 HP 4-stroke petrol drive unit with flexible shaft.',
 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80',
 15, 11, 4, 0,
 '[{"id":"sub-2-1","name":"38mm","availableQuantity":3,"totalQuantity":4,"rentedQuantity":1},{"id":"sub-2-2","name":"45mm","availableQuantity":5,"totalQuantity":6,"rentedQuantity":1},{"id":"sub-2-3","name":"50mm","availableQuantity":3,"totalQuantity":5,"rentedQuantity":2}]'),

(3, 5, 'EQ-PAL-001', 'Palanchi / Scaffolding Sets', 'Gamage Standard', 'SCF-2024', 'SCF-001',
 'Steel pipe frame scaffolding system with cross braces and base plates.',
 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=600&q=80',
 25, 20, 5, 0,
 '[{"id":"sub-3-1","name":"4ft (H)","availableQuantity":10,"totalQuantity":12,"rentedQuantity":2},{"id":"sub-3-2","name":"6ft (H)","availableQuantity":10,"totalQuantity":13,"rentedQuantity":3}]'),

(4, 2, 'EQ-CMP-001', 'Plate Compactor 100kg (Robin Engine)', 'Robin', 'EY20-PC100', 'PC-2024-005',
 '100kg operating weight plate compactor with Robin EY20 5HP engine.',
 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
 12, 8, 3, 1,
 '[{"id":"sub-4-1","name":"100kg Standard","availableQuantity":8,"totalQuantity":12,"rentedQuantity":3}]'),

(5, 2, 'EQ-RAM-001', 'Tamping Rammer / Trench Compactor 75kg', 'Honda', 'GX100-TR75', 'TR-2024-003',
 '75kg jumping jack rammer for narrow trenches and pipe beds.',
 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
 8, 5, 3, 0,
 '[{"id":"sub-5-1","name":"75kg Standard","availableQuantity":5,"totalQuantity":8,"rentedQuantity":3}]'),

(6, 3, 'EQ-BRK-001', 'Heavy Duty Demolition Breaker', 'Bosch Type', 'GSH 27 VC', 'BRK-2024-007',
 'Heavy road breaker with impact energy.',
 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=600&q=80',
 14, 10, 4, 0,
 '[{"id":"sub-6-1","name":"16kg (Hex 22mm)","availableQuantity":4,"totalQuantity":6,"rentedQuantity":2},{"id":"sub-6-2","name":"30kg (Hex 28mm)","availableQuantity":6,"totalQuantity":8,"rentedQuantity":2}]'),

(7, 3, 'EQ-ROT-001', 'Rotary Hammer Drill SDS-Max 11kg', 'Bosch', 'GBH 8-45 D', 'ROT-2024-019',
 '1500W SDS-Max rotary hammer for concrete drilling and chipping.',
 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=600&q=80',
 16, 12, 4, 0,
 '[{"id":"sub-7-1","name":"11kg Standard","availableQuantity":12,"totalQuantity":16,"rentedQuantity":4}]'),

(8, 4, 'EQ-BND-001', 'Electric Rebar / Steel Bar Bender', 'Taeyeon Type', 'TYB-HD32', 'BND-2024-002',
 'Electric rebar bending machine for steel reinforcement.',
 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80',
 5, 3, 2, 0,
 '[{"id":"sub-8-1","name":"25mm Max","availableQuantity":1,"totalQuantity":2,"rentedQuantity":1},{"id":"sub-8-2","name":"32mm Max","availableQuantity":2,"totalQuantity":3,"rentedQuantity":1}]'),

(9, 4, 'EQ-CUT-001', 'Electric Rebar / Steel Bar Cutter 32mm', 'Taeyeon Type', 'TYC-HD32', 'CUT-2024-002',
 '3-Phase 415V mechanical rebar cutter for rebar up to 32mm.',
 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80',
 5, 4, 1, 0,
 '[{"id":"sub-9-1","name":"32mm Standard","availableQuantity":4,"totalQuantity":5,"rentedQuantity":1}]'),

(10, 4, 'EQ-FLC-001', 'Walk-Behind Concrete Road / Floor Cutter', 'Honda Powered', 'Q450-GX390', 'FLC-2024-004',
 '13HP Honda GX390 petrol road saw with diamond blade.',
 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
 7, 5, 2, 0,
 '[{"id":"sub-10-1","name":"14-Inch Blade","availableQuantity":2,"totalQuantity":3,"rentedQuantity":1},{"id":"sub-10-2","name":"16-Inch Blade","availableQuantity":3,"totalQuantity":4,"rentedQuantity":1}]'),

(11, 7, 'EQ-PMP-001', 'Submersible Dewatering Mud Pump', 'Tsurumi Type', 'HS3.75S', 'PMP-2024-010',
 'Submersible trash/mud pump with agitation impeller.',
 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
 14, 10, 4, 0,
 '[{"id":"sub-11-1","name":"2-Inch Outlet","availableQuantity":5,"totalQuantity":7,"rentedQuantity":2},{"id":"sub-11-2","name":"3-Inch Outlet","availableQuantity":5,"totalQuantity":7,"rentedQuantity":2}]'),

(12, 6, 'EQ-GEN-001', 'Silent Diesel Generator 5 kVA (Single Phase)', 'Kipor Type', 'KDE6700T', 'GEN-2024-008',
 'Soundproof canopy 230V 5 kVA diesel generator with electric key start.',
 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=600&q=80',
 10, 8, 2, 0,
 '[{"id":"sub-12-1","name":"5 kVA Single Phase","availableQuantity":8,"totalQuantity":10,"rentedQuantity":2}]')

ON DUPLICATE KEY UPDATE `item_name` = VALUES(`item_name`), `image_url` = VALUES(`image_url`);

-- 4. Seed Sri Lankan Customers (matches CustomerContext.jsx defaults)
INSERT INTO `customers` (
    `id`, `customer_code`, `customer_type`, `first_name`, `last_name`,
    `business_name`, `nic_or_brn`, `phone_primary`, `phone_secondary`,
    `email`, `address_line1`, `address_line2`, `city`, `district`,
    `postal_code`, `status`, `notes`, `created_by_user_id`
) VALUES
(1, 'CUST-1001', 'CONTRACTOR', 'Sunil', 'Silva',
 'Silva Engineering Ltd', 'PV-84920 / 781290345V', '077 123 4567', '011 234 5678',
 'silva.engineering@gmail.com', 'No. 45, Baseline Road', 'Dematagoda', 'Colombo 09', 'Colombo',
 '00900', 'ACTIVE', 'Regular commercial contractor. High credit reliability.', 1),

(2, 'CUST-1002', 'CORPORATE', 'Nimal', 'Perera',
 'Perera Builders & Developers', 'PV-10293 / 820349281V', '071 987 6543', '081 223 3445',
 'pererabuilders.kandy@gmail.com', 'No. 112, Peradeniya Road', '', 'Kandy', 'Kandy',
 '20000', 'ACTIVE', 'Major residential builder in central province.', 1),

(3, 'CUST-1003', 'INDIVIDUAL', 'K. M.', 'Bandara',
 'Bandara Constructions', '198512304918', '072 345 6789', '',
 'bandaraconstr@sltnet.lk', '3rd Lane, Circular Road', '', 'Kurunegala', 'Kurunegala',
 '60000', 'ACTIVE', 'Foundation and masonry specialist.', 1),

(4, 'CUST-1004', 'CONTRACTOR', 'Kasun', 'Fernando',
 'Fernando Civil Works', '199120491823', '075 456 7890', '',
 'kasun.fernando.cw@gmail.com', 'No. 88, Beach Road', '', 'Negombo', 'Gampaha',
 '11500', 'ACTIVE', 'Drainage and road construction contractor.', 1),

(5, 'CUST-1005', 'CORPORATE', 'Chaminda', 'Wickramasinghe',
 'Wickrama Homes', '751928471V', '076 567 8901', '',
 'wickrama.homes@gmail.com', 'Kandy Road, Miriswatta', '', 'Gampaha', 'Gampaha',
 '11000', 'ACTIVE', 'Housing project contractor.', 1)

ON DUPLICATE KEY UPDATE `customer_code` = VALUES(`customer_code`);

-- 5. Seed Initial Active Rentals (matches RentalContext.jsx: Bill 0 and Bill 1)
INSERT INTO `rentals` (
    `id`, `rental_code`, `customer_id`, `handled_by_user_id`, `rental_date`,
    `expected_return_date`, `rental_status`, `notes`
) VALUES
(1, '0', 1, 1, '2026-10-25 09:00:00', '2026-11-15 17:00:00', 'ACTIVE', 'Dispatched to Dematagoda site.'),
(2, '1', 2, 1, '2026-10-21 10:30:00', '2026-11-10 17:00:00', 'ACTIVE', 'Dispatched to Peradeniya site.')
ON DUPLICATE KEY UPDATE `rental_code` = VALUES(`rental_code`);

-- 6. Seed Rental Line Items
INSERT INTO `rental_items` (
    `id`, `rental_id`, `goods_id`, `sub_category`, `quantity`, `returned_quantity`, `item_notes`
) VALUES
-- Bill 0: 1x 400L Concrete Mixer & 2x Concrete Vibrators (45mm)
(1, 1, 1, '400L Drum', 1, 0, 'Includes engine handle and oil checked'),
(2, 1, 2, '45mm', 2, 0, 'Includes 5m vibrating needles'),
-- Bill 1: 1x Plate Compactor 100kg
(3, 2, 4, '100kg Standard', 1, 0, 'Supplied with rubber mat and handle')
ON DUPLICATE KEY UPDATE `rental_id` = VALUES(`rental_id`);

-- 7. Seed Sample Historical Return (matches RentalContext.jsx returnLogs)
INSERT INTO `returns` (
    `id`, `return_code`, `rental_id`, `processed_by_user_id`, `return_date`, `remarks`
) VALUES
(1, 'RET-2026-0001', 1, 1, '2026-10-20 14:00:00', 'Kamal Construction partial return of scaffolding frames')
ON DUPLICATE KEY UPDATE `return_code` = VALUES(`return_code`);

INSERT INTO `return_items` (
    `id`, `return_id`, `rental_item_id`, `goods_id`, `sub_category`,
    `quantity_returned`, `days_count`, `item_condition`, `condition_notes`
) VALUES
(1, 1, 1, 3, '6ft (H)', 2, 5, 'GOOD', 'Returned in clean working order after 5 rental days')
ON DUPLICATE KEY UPDATE `return_id` = VALUES(`return_id`);

-- 8. Seed Maintenance Record (1 Unit under maintenance for Plate Compactor)
INSERT INTO `maintenance_records` (
    `id`, `maintenance_code`, `goods_id`, `initiated_by_user_id`, `maintenance_type`,
    `start_date`, `quantity_under_maintenance`, `issue_description`, `service_provider`,
    `cost`, `status`
) VALUES
(1, 'MNT-2026-0001', 4, 1, 'ROUTINE_SERVICE', '2026-11-01 08:30:00', 1,
 'Vibration belt replacement and carburetor cleaning.', 'Gamage Internal Workshop',
 3500.00, 'IN_PROGRESS')
ON DUPLICATE KEY UPDATE `maintenance_code` = VALUES(`maintenance_code`);

-- ------------------------------------------------------------------------------
-- 9. Rebase AUTO_INCREMENT for TiDB Distributed Architecture & Seed IDs
-- Prevents primary key collisions when inserting new records after initial seed
-- ------------------------------------------------------------------------------
ALTER TABLE `users` AUTO_INCREMENT = 1000;
ALTER TABLE `equipment_categories` AUTO_INCREMENT = 1000;
ALTER TABLE `goods` AUTO_INCREMENT = 1000;
ALTER TABLE `customers` AUTO_INCREMENT = 1000;
ALTER TABLE `rentals` AUTO_INCREMENT = 1000;
ALTER TABLE `rental_items` AUTO_INCREMENT = 1000;
ALTER TABLE `returns` AUTO_INCREMENT = 1000;
ALTER TABLE `return_items` AUTO_INCREMENT = 1000;
ALTER TABLE `maintenance_records` AUTO_INCREMENT = 1000;

