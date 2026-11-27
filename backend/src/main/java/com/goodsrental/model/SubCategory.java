package com.goodsrental.model;

public class SubCategory {
    private String id;
    private String name;
    private int availableQuantity;
    private int totalQuantity;
    private int rentedQuantity;

    public SubCategory() {
    }

    public SubCategory(String id, String name, int availableQuantity, int totalQuantity, int rentedQuantity) {
        this.id = id;
        this.name = name;
        this.availableQuantity = availableQuantity;
        this.totalQuantity = totalQuantity;
        this.rentedQuantity = rentedQuantity;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getAvailableQuantity() {
        return availableQuantity;
    }

    public void setAvailableQuantity(int availableQuantity) {
        this.availableQuantity = availableQuantity;
    }

    public int getTotalQuantity() {
        return totalQuantity;
    }

    public void setTotalQuantity(int totalQuantity) {
        this.totalQuantity = totalQuantity;
    }

    public int getRentedQuantity() {
        return rentedQuantity;
    }

    public void setRentedQuantity(int rentedQuantity) {
        this.rentedQuantity = rentedQuantity;
    }
}
