package com.komaverse.comics.dto;

/**
 * DTO trả về cho Frontend sau khi Đăng nhập / Đăng ký thành công.
 * Gồm mã token để xác thực các lần gọi API sau và thông tin cơ bản của user.
 */
public class AuthResponse {

    private String token;
    private Long id;
    private String fullName;
    private String email;
    private String role;

    public AuthResponse(String token, Long id, String fullName, String email, String role) {
        this.token = token;
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
    }

    public String getToken() { return token; }
    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
}
