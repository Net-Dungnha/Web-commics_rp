package com.komaverse.comics.repository;

import com.komaverse.comics.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * REPOSITORY CHO BẢNG "users".
 */
public interface UserRepository extends JpaRepository<User, Long> {

    // Tìm người dùng theo email (dùng khi đăng nhập)
    Optional<User> findByEmailIgnoreCase(String email);

    // Kiểm tra xem email đã được đăng ký trước đó chưa
    boolean existsByEmailIgnoreCase(String email);
}
