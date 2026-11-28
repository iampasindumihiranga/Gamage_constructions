package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.dto.AuthRequest;
import com.goodsrental.dto.AuthResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping({"/api/auth", "/auth"})
public class AuthController {

    private final String adminUsername;
    private final String adminPassword;

    public AuthController(
            @Value("${app.admin.username:admin}") String adminUsername,
            @Value("${app.admin.password:admin123}") String adminPassword) {
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody AuthRequest authRequest) {
        String inputUser = authRequest.getUsername() != null ? authRequest.getUsername().trim() : "";
        String inputPass = authRequest.getPassword() != null ? authRequest.getPassword().trim() : "";
        String configuredUser = adminUsername != null ? adminUsername.trim() : "admin";
        String configuredPass = adminPassword != null ? adminPassword.trim() : "admin123";

        if (configuredUser.equalsIgnoreCase(inputUser) && configuredPass.equals(inputPass)) {
            String token = "admin-token-" + UUID.randomUUID();
            AuthResponse response = new AuthResponse(token, configuredUser, "ADMIN", "Admin authentication successful");
            return ResponseEntity.ok(ApiResponse.success("Login successful", response));
        }

        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error("Invalid admin credentials. Please check application.properties."));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout() {
        return ResponseEntity.ok(ApiResponse.success("Admin logged out successfully", null));
    }
}
