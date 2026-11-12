package com.goodsrental.dto;

import java.util.Map;

public class DatabaseHealthDto {

    private String status;
    private String databaseProductName;
    private String databaseProductVersion;
    private String currentDatabase;
    private boolean connected;
    private Map<String, Long> tableRowCounts;

    public DatabaseHealthDto() {
    }

    public DatabaseHealthDto(String status, String databaseProductName, String databaseProductVersion,
                             String currentDatabase, boolean connected, Map<String, Long> tableRowCounts) {
        this.status = status;
        this.databaseProductName = databaseProductName;
        this.databaseProductVersion = databaseProductVersion;
        this.currentDatabase = currentDatabase;
        this.connected = connected;
        this.tableRowCounts = tableRowCounts;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getDatabaseProductName() {
        return databaseProductName;
    }

    public void setDatabaseProductName(String databaseProductName) {
        this.databaseProductName = databaseProductName;
    }

    public String getDatabaseProductVersion() {
        return databaseProductVersion;
    }

    public void setDatabaseProductVersion(String databaseProductVersion) {
        this.databaseProductVersion = databaseProductVersion;
    }

    public String getCurrentDatabase() {
        return currentDatabase;
    }

    public void setCurrentDatabase(String currentDatabase) {
        this.currentDatabase = currentDatabase;
    }

    public boolean isConnected() {
        return connected;
    }

    public void setConnected(boolean connected) {
        this.connected = connected;
    }

    public Map<String, Long> getTableRowCounts() {
        return tableRowCounts;
    }

    public void setTableRowCounts(Map<String, Long> tableRowCounts) {
        this.tableRowCounts = tableRowCounts;
    }
}
