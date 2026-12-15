package com.komaverse.comics.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * BẢNG "users" TRONG CƠ SỞ DỮ LIỆU.
 *
 * Lưu thông tin tài khoản người mua hàng và tài khoản quản trị viên (ADMIN).
 */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Tên hiển thị của người dùng (ví dụ: "Nguyễn Văn A")
    @Column(nullable = false)
    private String fullName;

    // Email dùng để đăng nhập (duy nhất, không được trùng nhau)
    @Column(nullable = false, unique = true)
    private String email;

    // Mật khẩu đã được mã hóa BCrypt. @JsonIgnore giúp mật khẩu KHÔNG BAO GIỜ bị lộ ra API JSON.
    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    // Vai trò: "CUSTOMER" (khách hàng) hoặc "ADMIN" (người bán / quản trị)
    @Column(nullable = false)
    private String role = "CUSTOMER";

    private LocalDateTime createdAt = LocalDateTime.now();

    public User() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
