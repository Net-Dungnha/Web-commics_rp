package com.komaverse.comics.controller;

import com.komaverse.comics.dto.AuthRequest;
import com.komaverse.comics.dto.AuthResponse;
import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.UserRepository;
import com.komaverse.comics.service.TokenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * API XÁC THỰC NGƯỜI DÙNG (/api/auth).
 *
 * Bao gồm 3 chức năng chính:
 * - POST /api/auth/register : Đăng ký tài khoản mới
 * - POST /api/auth/login    : Đăng nhập lấy token
 * - GET  /api/auth/me       : Lấy thông tin người dùng hiện tại từ token
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final TokenService tokenService;

    public AuthController(UserRepository userRepository, TokenService tokenService) {
        this.userRepository = userRepository;
        this.tokenService = tokenService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody AuthRequest request) {
        // Kiểm tra email đã tồn tại hay chưa
        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email này đã được sử dụng");
        }

        String fullName = (request.getFullName() == null || request.getFullName().isBlank())
                ? request.getEmail().split("@")[0]
                : request.getFullName().trim();

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPasswordHash(tokenService.hashPassword(request.getPassword()));
        user.setRole("CUSTOMER");

        User saved = userRepository.save(user);
        String token = tokenService.generateToken(saved);
        return new AuthResponse(token, saved.getId(), saved.getFullName(), saved.getEmail(), saved.getRole());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"
                ));

        if (!tokenService.matchesPassword(request.getPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng");
        }

        String token = tokenService.generateToken(user);
        return new AuthResponse(token, user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }

    @GetMapping("/me")
    public AuthResponse me(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        User user = tokenService.extractUserFromHeader(authHeader)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn"));
        return new AuthResponse(null, user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }
}
