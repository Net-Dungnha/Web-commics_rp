package com.komaverse.comics.repository;

import com.komaverse.comics.model.Order;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * REPOSITORY CHO BẢNG "orders".
 */
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Lấy lịch sử đơn hàng của một user (đơn mới nhất lên đầu)
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    // Lấy toàn bộ đơn hàng (dành cho Admin), sắp xếp mới nhất trước
    List<Order> findAllByOrderByCreatedAtDesc();
}
