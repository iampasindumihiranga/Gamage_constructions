package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.dto.StockUpdateRequest;
import com.goodsrental.model.Category;
import com.goodsrental.model.Goods;
import com.goodsrental.service.CategoryService;
import com.goodsrental.service.GoodsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class GoodsController {

    private final GoodsService goodsService;
    private final CategoryService categoryService;

    public GoodsController(GoodsService goodsService, CategoryService categoryService) {
        this.goodsService = goodsService;
        this.categoryService = categoryService;
    }

    // Goods / Equipment
    @GetMapping({"/api/goods", "/goods"})
    public ResponseEntity<ApiResponse<List<Goods>>> getAllGoods() {
        List<Goods> goodsList = goodsService.getAllGoods();
        return ResponseEntity.ok(ApiResponse.success("Goods inventory retrieved successfully", goodsList));
    }

    @GetMapping({"/api/goods/{id}", "/goods/{id}"})
    public ResponseEntity<ApiResponse<Goods>> getGoodsById(@PathVariable String id) {
        Goods goods = goodsService.getGoodsByIdOrCode(id);
        return ResponseEntity.ok(ApiResponse.success("Equipment retrieved successfully", goods));
    }

    @PostMapping({"/api/goods", "/goods"})
    public ResponseEntity<ApiResponse<Goods>> createGoods(@RequestBody Goods goods) {
        Goods created = goodsService.createGoods(goods);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Equipment added successfully", created));
    }

    @PutMapping({"/api/goods/{id}", "/goods/{id}"})
    public ResponseEntity<ApiResponse<Goods>> updateGoods(@PathVariable String id, @RequestBody Goods goods) {
        Goods updated = goodsService.updateGoods(id, goods);
        return ResponseEntity.ok(ApiResponse.success("Equipment updated successfully", updated));
    }

    @PostMapping({"/api/goods/{id}/stock", "/goods/{id}/stock"})
    public ResponseEntity<ApiResponse<Goods>> addStock(@PathVariable String id, @RequestBody StockUpdateRequest request) {
        Goods updated = goodsService.addStock(id, request.getQuantity());
        return ResponseEntity.ok(ApiResponse.success("Stock updated successfully", updated));
    }

    @DeleteMapping({"/api/goods/{id}", "/goods/{id}"})
    public ResponseEntity<ApiResponse<Void>> deleteGoods(@PathVariable String id) {
        goodsService.deleteGoods(id);
        return ResponseEntity.ok(ApiResponse.success("Equipment removed successfully", null));
    }

    @PatchMapping({"/api/goods/{id}/deactivate", "/goods/{id}/deactivate"})
    public ResponseEntity<ApiResponse<Void>> deactivateGoods(@PathVariable String id) {
        goodsService.deleteGoods(id);
        return ResponseEntity.ok(ApiResponse.success("Equipment removed successfully", null));
    }

    // Equipment Categories
    @GetMapping({"/api/categories", "/categories"})
    public ResponseEntity<ApiResponse<List<Category>>> getAllCategories() {
        List<Category> categories = categoryService.getAllCategories();
        return ResponseEntity.ok(ApiResponse.success("Categories retrieved successfully", categories));
    }

    @PostMapping({"/api/categories", "/categories"})
    public ResponseEntity<ApiResponse<Category>> createCategory(@RequestBody Category category) {
        Category created = categoryService.createCategory(category);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Category created successfully", created));
    }
}
