# Goods Rental Management System - Backend

Backend service for a single construction tools and machinery rental shop in Sri Lanka.
Built with **Spring Boot 3.3.5**, **Java 21**, **Spring JDBC (`JdbcTemplate`)**, and **MySQL 8**.

> **Note on Architecture**: This project deliberately uses **Spring JDBC (`JdbcTemplate`)** without Spring Data JPA or Hibernate, ensuring fine-grained SQL performance, direct control over transactions, strict query transparency, and prevention of JPA entity overhead.

---

## Prerequisites

- **Java**: JDK 21 (Temurin 21 recommended)
- **Build Tool**: Apache Maven 3.9+
- **Database**: MySQL 8.0+ running on `localhost:3306`
- **Database Schema**: Created using `database/goods_rental_management.sql`

---

## Project Structure (Phase 1)

```text
├── database/
│   └── goods_rental_management.sql        # Database DDL, constraints & catalog seed data
├── src/
│   ├── main/
│   │   ├── java/com/goodsrental/
│   │   │   ├── GoodsRentalApplication.java # Spring Boot entrypoint
│   │   │   ├── config/
│   │   │   │   ├── DatabaseConfig.java     # JdbcTemplate, NamedParameterJdbcTemplate & TransactionManager
│   │   │   │   ├── CorsConfig.java         # CORS mappings for http://localhost:5173
│   │   │   │   └── SecurityConfig.java     # Spring Security & BCrypt configuration
│   │   │   ├── controller/
│   │   │   │   └── DatabaseHealthController.java # /api/health and /api/health/ping
│   │   │   ├── service/
│   │   │   │   └── DatabaseHealthService.java    # Schema verification & connectivity check
│   │   │   ├── repository/
│   │   │   │   └── RepositoryMarker.java         # JdbcTemplate repository package
│   │   │   ├── security/
│   │   │   │   └── SecurityMarker.java           # Authentication package
│   │   │   ├── dto/
│   │   │   │   ├── ApiResponse.java              # Standard API response wrapper
│   │   │   │   └── DatabaseHealthDto.java        # Health check response DTO
│   │   │   └── exception/
│   │   │       ├── AppException.java             # Base domain exception
│   │   │       ├── ResourceNotFoundException.java# 404 handler
│   │   │       └── GlobalExceptionHandler.java   # Centralized REST error handler
│   │   └── resources/
│   │       └── application.properties     # Config with DB_URL, DB_USERNAME, DB_PASSWORD
│   └── test/
│       └── java/com/goodsrental/
│           └── GoodsRentalApplicationTests.java
├── .env.example                           # Template for local environment variables
├── .gitignore                             # Secret & build artifact exclusions
├── pom.xml                                # Maven build definition (Java 21, Spring Boot 3.3.5)
└── README.md
```

---

## Environment Variables Configuration

The application reads configuration from environment variables with safe local defaults in `src/main/resources/application.properties`:

| Variable | Description | Default Fallback |
|---|---|---|
| `DB_URL` | JDBC Connection URL | `jdbc:mysql://localhost:3306/goods_rental_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Colombo` |
| `DB_USERNAME` | MySQL database username | `root` |
| `DB_PASSWORD` | MySQL database password | *(empty)* |
| `PORT` | HTTP Server port | `8080` |
| `CORS_ALLOWED_ORIGINS` | Permitted frontend origins | `http://localhost:5173` |

### Setting Environment Variables in PowerShell

Before running the backend, set your local MySQL credentials:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/goods_rental_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Colombo"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password_here"
```

---

## Build Instructions

To compile the project and download all dependencies:

```powershell
mvn clean compile
```

To run test compilation:

```powershell
mvn test-compile
```

To package into an executable JAR:

```powershell
mvn clean package -DskipTests
```

---

## Running the Application

Ensure your MySQL 8 service is running, your database credentials are set, and execute:

```powershell
mvn spring-boot:run
```

Or run the packaged JAR:

```powershell
java -jar target/goods-rental-management-backend-1.0.0-SNAPSHOT.jar
```

---

## Phase 1 API Verification

Once started, verify that the backend and database connection are operational:

### 1. Simple Ping Check
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/health/ping" -Method GET
```
**Response:**
```json
{
  "success": true,
  "message": "Goods Rental Management API is running",
  "data": "PONG",
  "timestamp": "2026-10-26T12:50:00"
}
```

### 2. Comprehensive Database Connectivity & Schema Health Check
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/health" -Method GET
```
**Response (when connected successfully):**
```json
{
  "success": true,
  "message": "Database connection is healthy and verified",
  "data": {
    "status": "UP",
    "databaseProductName": "MySQL",
    "databaseProductVersion": "8.0.xx",
    "currentDatabase": "goods_rental_management",
    "connected": true,
    "tableRowCounts": {
      "users": 0,
      "customers": 0,
      "equipment_categories": 8,
      "goods": 14,
      "rentals": 0,
      "rental_items": 0,
      "returns": 0,
      "return_items": 0,
      "maintenance_records": 0
    }
  },
  "timestamp": "2026-10-26T12:50:00"
}
```
