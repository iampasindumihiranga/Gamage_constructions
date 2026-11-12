
CREATE DATABASE IF NOT EXISTS `goods_rental_management`
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE `goods_rental_management`;

-- Enforce strict SQL mode and foreign key checks
SET FOREIGN_KEY_CHECKS = 0;
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Drop obsolete views and tables if they exist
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
--              Customers do not have login access and are tracked separately.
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
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Optimistic concurrency & sync conflict resolution counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag (0=active, 1=deleted) to preserve audit trails',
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
--              Includes Sri Lankan administrative district and identity/business registration.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal surrogate primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `customer_code` VARCHAR(30) NOT NULL COMMENT 'Unique formatted identifier (e.g., CUST-0001)',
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
    `created_by_user_id` BIGINT UNSIGNED NULL COMMENT 'Staff member who registered the customer',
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
--              Maintains total, available, rented, and maintenance quantities.
--              Includes strict CHECK constraints to prevent negative stock counts.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `goods` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `category_id` BIGINT UNSIGNED NULL COMMENT 'Foreign key to equipment category (optional)',
    `item_code` VARCHAR(50) NOT NULL COMMENT 'SKU or unique inventory asset code (e.g., EQ-MIX-001)',
    `item_name` VARCHAR(150) NOT NULL COMMENT 'Standard name of the machinery/tool',
    `brand` VARCHAR(100) NULL COMMENT 'Manufacturer/brand name (e.g., Honda, Bosch, Robin)',
    `model_number` VARCHAR(100) NULL COMMENT 'Equipment model number',
    `serial_number` VARCHAR(100) NULL COMMENT 'Factory serial number or chassis identifier',
    `description` TEXT NULL COMMENT 'Specifications and operating instructions',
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
    `rental_code` VARCHAR(50) NOT NULL COMMENT 'Invoice/Order code (e.g., RNT-2026-0001)',
    `customer_id` BIGINT UNSIGNED NOT NULL COMMENT 'Renting customer foreign key',
    `handled_by_user_id` BIGINT UNSIGNED NOT NULL COMMENT 'Staff member who opened/issued the rental',
    `rental_date` DATETIME NOT NULL COMMENT 'Date and time equipment was rented out',
    `expected_return_date` DATETIME NOT NULL COMMENT 'Agreed return date and time',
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
        REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT `chk_rentals_dates` CHECK (`expected_return_date` >= `rental_date`)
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
        REFERENCES `rentals` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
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
    `processed_by_user_id` BIGINT UNSIGNED NOT NULL COMMENT 'Staff member who inspected and received equipment',
    `return_date` DATETIME NOT NULL COMMENT 'Date and time goods were physically received back',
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
        REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Equipment return transactions header';

-- ------------------------------------------------------------------------------
-- Table 8: return_items
-- Description: Line item breakdown for each return transaction. Records quantities,
--              physical condition inspection, and sub-category.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `return_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Internal primary key',
    `uuid` CHAR(36) NOT NULL DEFAULT (UUID()) COMMENT 'Offline sync identifier',
    `return_id` BIGINT UNSIGNED NOT NULL COMMENT 'Parent return transaction foreign key',
    `rental_item_id` BIGINT UNSIGNED NOT NULL COMMENT 'Corresponding rental line item foreign key',
    `goods_id` BIGINT UNSIGNED NOT NULL COMMENT 'Equipment returned foreign key',
    `sub_category` VARCHAR(100) NULL COMMENT 'Size / sub-category returned',
    `quantity_returned` INT NOT NULL COMMENT 'Number of units returned in this batch',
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
        REFERENCES `returns` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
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
    `initiated_by_user_id` BIGINT UNSIGNED NOT NULL COMMENT 'Staff member who created service ticket',
    `maintenance_type` ENUM('PREVENTIVE', 'CORRECTIVE', 'CALIBRATION', 'INSPECTION', 'OVERHAUL') NOT NULL COMMENT 'Service classification',
    `start_date` DATE NOT NULL COMMENT 'Maintenance commencement date',
    `completion_date` DATE NULL DEFAULT NULL COMMENT 'Date equipment returned to active fleet',
    `quantity_under_maintenance` INT NOT NULL DEFAULT 1 COMMENT 'Number of units undergoing this service',
    `cost` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'Maintenance/parts cost in LKR',
    `service_provider` VARCHAR(150) NULL COMMENT 'Internal workshop or external contractor/mechanic name',
    `technician_name` VARCHAR(100) NULL COMMENT 'Assigned technician or engineer',
    `issue_description` TEXT NOT NULL COMMENT 'Observed defect, breakdown reason, or service checklist',
    `action_taken` TEXT NULL COMMENT 'Repairs executed, replaced parts, and testing results',
    `status` ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'IN_PROGRESS' COMMENT 'Job lifecycle status',
    `sync_version` INT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Sync version counter',
    `is_deleted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Soft delete flag',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Creation timestamp',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Modification timestamp',

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_maintenance_uuid` (`uuid`),
    UNIQUE KEY `uk_maintenance_code` (`maintenance_code`),
    KEY `idx_maint_goods` (`goods_id`),
    KEY `idx_maint_user` (`initiated_by_user_id`),
    KEY `idx_maint_status` (`status`),
    KEY `idx_maint_type` (`maintenance_type`),
    KEY `idx_maint_dates` (`start_date`, `completion_date`),
    KEY `idx_maint_sync` (`updated_at`, `is_deleted`),

    CONSTRAINT `fk_maintenance_goods` FOREIGN KEY (`goods_id`)
        REFERENCES `goods` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_maintenance_user` FOREIGN KEY (`initiated_by_user_id`)
        REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT `chk_maint_qty` CHECK (`quantity_under_maintenance` > 0),
    CONSTRAINT `chk_maint_cost` CHECK (`cost` >= 0.00),
    CONSTRAINT `chk_maint_dates` CHECK (`completion_date` IS NULL OR `completion_date` >= `start_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Equipment maintenance and servicing records';

-- ------------------------------------------------------------------------------
-- 2. Database Views for Reporting & Business Logic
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
INNER JOIN `users` u ON r.handled_by_user_id = u.id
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
INNER JOIN `equipment_categories` cat ON g.category_id = cat.id
WHERE g.is_deleted = 0;

-- ------------------------------------------------------------------------------
-- 3. Initial Seed Data: Equipment Categories & Construction Goods
-- Note: NO user credentials or customer personal records are seeded here.
-- ------------------------------------------------------------------------------

-- Seed Equipment Categories commonly hired in Sri Lankan construction
INSERT INTO `equipment_categories` (`category_code`, `category_name`, `description`) VALUES
('CAT-CONC', 'Concrete & Masonry Equipment', 'Concrete mixers, poker vibrators, screeds, power trowels and masonry tools'),
('CAT-EARTH', 'Earthmoving & Compaction', 'Plate compactors, tamping rammers, roller compactors and trenchers'),
('CAT-DEMO', 'Demolition & Breaking Tools', 'Heavy duty jackhammers, demolition breakers and rotary SDS drills'),
('CAT-CUT', 'Cutting & Bending Machinery', 'Rebar benders, rebar cutters, concrete road cutters and table brick saws'),
('CAT-POW', 'Power Generation & Site Lighting', 'Silent diesel generators, portable petrol generator units and floodlight masts'),
('CAT-PUMP', 'Dewatering & Water Pumps', 'Submersible mud pumps, trash pumps and petrol/diesel suction water pumps'),
('CAT-ACCESS', 'Access & Scaffolding Equipment', 'Aluminium mobile scaffold towers, heavy duty prop jacks and extension ladders'),
('CAT-COMP', 'Air Compressors & Pneumatics', 'Portable diesel screw compressors and pneumatic breaker attachments')
ON DUPLICATE KEY UPDATE `category_name` = VALUES(`category_name`);

-- Seed Construction Tools & Machinery Goods Catalog
INSERT INTO `goods` (
    `category_id`, `item_code`, `item_name`, `brand`, `model_number`,
    `serial_number`, `description`, `total_quantity`, `available_quantity`,
    `rented_quantity`, `under_maintenance_quantity`, `sub_categories`
) VALUES
-- Concrete & Masonry
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-CONC'),
 'EQ-MIX-001', '1-Bag Concrete Mixer (Diesel Engine)', 'Tiger Mach', 'TM-400D', 'CM-2024-001',
 '400L batch capacity, heavy duty tilting drum powered by 6HP Changfa diesel engine.',
 4, 4, 0, 0, '[{"name":"400L Drum","availableQuantity":4,"totalQuantity":4}]'),

((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-CONC'),
 'EQ-VIB-001', 'Concrete Poker Vibrator (Petrol)', 'Honda', 'GX160-PV', 'PV-2024-012',
 '5.5 HP 4-stroke petrol engine drive unit supplied with flexible shaft.',
 8, 8, 0, 0, '[{"name":"38mm","availableQuantity":3,"totalQuantity":3},{"name":"45mm","availableQuantity":3,"totalQuantity":3},{"name":"50mm","availableQuantity":2,"totalQuantity":2}]'),

-- Earthmoving & Compaction
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-EARTH'),
 'EQ-CMP-001', 'Plate Compactor 100kg (Robin Engine)', 'Robin / Mikasa Type', 'EY20-PC100', 'PC-2024-005',
 '100kg operating weight plate compactor with Robin EY20 5HP engine.',
 6, 6, 0, 0, '[{"name":"100kg Standard","availableQuantity":6,"totalQuantity":6}]'),

((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-EARTH'),
 'EQ-RAM-001', 'Tamping Rammer / Trench Compactor 75kg', 'Honda', 'GX100-TR75', 'TR-2024-003',
 'High-impact 75kg jumping jack rammer with Honda 4-stroke engine.',
 3, 3, 0, 0, '[{"name":"75kg Standard","availableQuantity":3,"totalQuantity":3}]'),

-- Demolition & Breaking Tools
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-DEMO'),
 'EQ-BRK-001', 'Heavy Duty Demolition Breaker', 'Bosch / Dewalt Type', 'GSH 27 VC', 'BRK-2024-007',
 'Heavy road breaker with impact energy.',
 5, 5, 0, 0, '[{"name":"16kg (Hex 22mm)","availableQuantity":2,"totalQuantity":2},{"name":"30kg (Hex 28mm)","availableQuantity":3,"totalQuantity":3}]'),

((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-DEMO'),
 'EQ-ROT-001', 'Rotary Hammer Drill SDS-Max 11kg', 'Bosch', 'GBH 8-45 D', 'ROT-2024-019',
 '1500W SDS-Max rotary hammer for heavy concrete drilling and chipping.',
 6, 6, 0, 0, '[{"name":"11kg Standard","availableQuantity":6,"totalQuantity":6}]'),

-- Cutting & Bending Machinery
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-CUT'),
 'EQ-BND-001', 'Electric Rebar / Steel Bar Bender', 'Taeyeon Type', 'TYB-HD32', 'BND-2024-002',
 '3-Phase 415V electric rebar bending machine.',
 2, 2, 0, 0, '[{"name":"25mm","availableQuantity":1,"totalQuantity":1},{"name":"32mm","availableQuantity":1,"totalQuantity":1}]'),

((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-CUT'),
 'EQ-CUT-001', 'Electric Rebar / Steel Bar Cutter 32mm', 'Taeyeon Type', 'TYC-HD32', 'CUT-2024-002',
 'Mechanical rebar cutting machine for steel up to 32mm.',
 2, 2, 0, 0, '[{"name":"32mm Standard","availableQuantity":2,"totalQuantity":2}]'),

((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-CUT'),
 'EQ-FLC-001', 'Walk-Behind Concrete Road / Floor Cutter', 'Honda Powered', 'Q450-GX390', 'FLC-2024-004',
 '13HP Honda GX390 petrol road saw.',
 3, 3, 0, 0, '[{"name":"14-Inch","availableQuantity":1,"totalQuantity":1},{"name":"16-Inch","availableQuantity":2,"totalQuantity":2}]'),

-- Power Generation & Site Lighting
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-POW'),
 'EQ-GEN-001', 'Silent Diesel Generator 5 kVA (Single Phase)', 'Kipor / Denyo Type', 'KDE6700T', 'GEN-2024-008',
 'Soundproof canopy single phase 230V 5 kVA diesel generator.',
 4, 4, 0, 0, '[{"name":"5 kVA Single Phase","availableQuantity":4,"totalQuantity":4}]'),

-- Dewatering & Water Pumps
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-PUMP'),
 'EQ-PMP-001', 'Submersible Dewatering Mud Pump', 'Tsurumi Type', 'HS3.75S', 'PMP-2024-010',
 'Heavy duty submersible trash/mud pump.',
 5, 5, 0, 0, '[{"name":"2-Inch","availableQuantity":2,"totalQuantity":2},{"name":"3-Inch","availableQuantity":3,"totalQuantity":3}]'),

-- Access & Scaffolding
((SELECT `id` FROM `equipment_categories` WHERE `category_code` = 'CAT-ACCESS'),
 'EQ-SCF-001', 'Aluminium Mobile Scaffolding Tower (Height 6.2m)', 'EuroScaffold', 'ALU-TW-62', 'SCF-2024-001',
 'Double-width aluminium tower with lockable caster wheels.',
 3, 3, 0, 0, '[{"name":"Height 6.2m","availableQuantity":3,"totalQuantity":3}]')

ON DUPLICATE KEY UPDATE `item_name` = VALUES(`item_name`);
