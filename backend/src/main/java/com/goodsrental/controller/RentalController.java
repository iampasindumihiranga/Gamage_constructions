package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.dto.ReturnRequest;
import com.goodsrental.model.Rental;
import com.goodsrental.model.ReturnRecord;
import com.goodsrental.service.RentalService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/rentals", "/rentals"})
public class RentalController {

    private final RentalService rentalService;

    public RentalController(RentalService rentalService) {
        this.rentalService = rentalService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Rental>>> getAllRentals() {
        List<Rental> rentals = rentalService.getAllRentals();
        return ResponseEntity.ok(ApiResponse.success("Rental agreements retrieved successfully", rentals));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Rental>> getRentalById(@PathVariable String id) {
        Rental rental = rentalService.getRentalByIdOrCode(id);
        return ResponseEntity.ok(ApiResponse.success("Rental agreement retrieved successfully", rental));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Rental>> createRental(@RequestBody Rental rental) {
        Rental created = rentalService.createRental(rental);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Rental agreement created successfully", created));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Rental>> updateRentalStatus(@PathVariable String id, @RequestBody Map<String, String> statusBody) {
        String status = statusBody != null ? statusBody.get("status") : "ACTIVE";
        Rental updated = rentalService.updateRentalStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Rental status updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteRental(@PathVariable String id) {
        rentalService.deleteRental(id);
        return ResponseEntity.ok(ApiResponse.success("Rental agreement deleted and stock restored", null));
    }

    @PostMapping("/{rentalCode}/return")
    public ResponseEntity<ApiResponse<ReturnRecord>> returnRentalItems(@PathVariable String rentalCode, @RequestBody ReturnRequest returnRequest) {
        ReturnRecord returnRecord = rentalService.returnItems(rentalCode, returnRequest);
        return ResponseEntity.ok(ApiResponse.success("Equipment returned successfully", returnRecord));
    }
}
