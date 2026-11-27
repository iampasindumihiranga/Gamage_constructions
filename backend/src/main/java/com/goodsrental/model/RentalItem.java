package com.goodsrental.model;

public class RentalItem {
    private String itemCode;
    private String itemName;
    private String subCategory;
    private int quantity;
    private int returnedQuantity = 0;

    public RentalItem() {
    }

    public RentalItem(String itemCode, String itemName, String subCategory, int quantity, int returnedQuantity) {
        this.itemCode = itemCode;
        this.itemName = itemName;
        this.subCategory = subCategory;
        this.quantity = quantity;
        this.returnedQuantity = returnedQuantity;
    }

    public String getItemCode() {
        return itemCode;
    }

    public void setItemCode(String itemCode) {
        this.itemCode = itemCode;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getSubCategory() {
        return subCategory;
    }

    public void setSubCategory(String subCategory) {
        this.subCategory = subCategory;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public int getReturnedQuantity() {
        return returnedQuantity;
    }

    public void setReturnedQuantity(int returnedQuantity) {
        this.returnedQuantity = returnedQuantity;
    }
}
