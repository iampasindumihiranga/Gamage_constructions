package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.model.ReturnRecord;
import com.goodsrental.service.ReturnRecordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/returns", "/returns"})
public class ReturnController {

    private final ReturnRecordService returnRecordService;

    public ReturnController(ReturnRecordService returnRecordService) {
        this.returnRecordService = returnRecordService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ReturnRecord>>> getAllReturns() {
        List<ReturnRecord> returns = returnRecordService.getAllReturns();
        return ResponseEntity.ok(ApiResponse.success("Return records retrieved successfully", returns));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ReturnRecord>> createReturn(@RequestBody ReturnRecord returnRecord) {
        ReturnRecord created = returnRecordService.createReturn(returnRecord);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Return record logged successfully", created));
    }
}
