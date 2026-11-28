package com.goodsrental.controller;

import com.goodsrental.dto.ApiResponse;
import com.goodsrental.dto.AuthRequest;
import com.goodsrental.dto.AuthResponse;
import com.goodsrental.dto.ChangePasswordRequest;
import com.goodsrental.model.User;
import com.goodsrental.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping({"/api/auth", "/auth"})
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String defaultAdminUsername;
    private final String defaultAdminPassword;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.username:}") String defaultAdminUsername,
            @Value("${app.admin.password:}") String defaultAdminPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.defaultAdminUsername = defaultAdminUsername;
        this.defaultAdminPassword = defaultAdminPassword;
    }

    /**
     * Seeds an initial admin user in MongoDB if the users collection is empty and env credentials are provided.
     */
    private void ensureDefaultAdminExists() {
        if (userRepository.count() == 0) {
            String username = defaultAdminUsername != null ? defaultAdminUsername.trim() : "";
            String password = defaultAdminPassword != null ? defaultAdminPassword.trim() : "";
            if (!username.isEmpty() && !password.isEmpty()) {
                userRepository.save(new User(username, passwordEncoder.encode(password), "ADMIN"));
            }
        }
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody AuthRequest authRequest) {
        ensureDefaultAdminExists();

        String inputUser = authRequest.getUsername() != null ? authRequest.getUsername().trim() : "";
        String inputPass = authRequest.getPassword() != null ? authRequest.getPassword().trim() : "";

        Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(inputUser);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (passwordEncoder.matches(inputPass, user.getPasswordHash())) {
                String token = "admin-token-" + UUID.randomUUID();
                AuthResponse response = new AuthResponse(
                        token,
                        user.getUsername(),
                        user.getRole() != null ? user.getRole() : "ADMIN",
                        "Admin authentication successful"
                );
                return ResponseEntity.ok(ApiResponse.success("Login successful", response));
            }
        }

        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error("Invalid admin username or password."));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<String>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        ensureDefaultAdminExists();

        String targetUsername = request.getUsername() != null ? request.getUsername().trim() : "";
        if (targetUsername.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("Username is required."));
        }

        Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(targetUsername);
        if (userOpt.isEmpty()) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("User account not found."));
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(request.getCurrentPassword().trim(), user.getPasswordHash())) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Current password is incorrect."));
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword().trim()));
        userRepository.save(user);

        return ResponseEntity.ok(ApiResponse.success("Password updated successfully in database", null));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout() {
        return ResponseEntity.ok(ApiResponse.success("Admin logged out successfully", null));
    }
}
