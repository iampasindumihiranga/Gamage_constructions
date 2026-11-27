package com.goodsrental.dto;

public class ReturnRequest {
    private String itemCode;
    private String subCategory;
    private int quantityReturning;
    private String condition = "GOOD";
    private String remarks;

    public ReturnRequest() {
    }

    public String getItemCode() {
        return itemCode;
    }

    public void setItemCode(String itemCode) {
        this.itemCode = itemCode;
    }

    public String getSubCategory() {
        return subCategory;
    }

    public void setSubCategory(String subCategory) {
        this.subCategory = subCategory;
    }

    public int getQuantityReturning() {
        return quantityReturning;
    }

    public void setQuantityReturning(int quantityReturning) {
        this.quantityReturning = quantityReturning;
    }

    public String getCondition() {
        return condition;
    }

    public void setCondition(String condition) {
        this.condition = condition;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }
}
