package com.komaverse.comics.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * BẢNG "orders" TRONG CƠ SỞ DỮ LIỆU.
 *
 * Lưu thông tin tổng quan của 1 đơn đặt hàng (người nhận, địa chỉ, tổng tiền, trạng thái).
 * Một Order sẽ chứa nhiều OrderItem (chi tiết từng cuốn truyện đã mua).
 */
@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Mã đơn hàng dễ đọc cho khách hàng (ví dụ: "KM-20261202-1042")
    @Column(nullable = false, unique = true)
    private String orderCode;

    // ID người dùng đặt hàng (có thể null nếu mua không cần đăng nhập)
    private Long userId;

    // Thông tin giao hàng
    @Column(nullable = false)
    private String customerName;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false, length = 500)
    private String shippingAddress;

    // Phương thức thanh toán: "COD" (tiền mặt khi nhận) hoặc "BANK_TRANSFER" (chuyển khoản)
    @Column(nullable = false)
    private String paymentMethod = "COD";

    // Ghi chú thêm của khách hàng
    private String note;

    // Tổng tiền đơn hàng (đã bao gồm phí ship nếu có)
    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal totalAmount;

    // Trạng thái đơn: "CONFIRMED" (Đã xác nhận), "SHIPPING" (Đang giao), "COMPLETED" (Hoàn tất)
    @Column(nullable = false)
    private String status = "CONFIRMED";

    private LocalDateTime createdAt = LocalDateTime.now();

    // Danh sách các cuốn truyện trong đơn hàng này.
    // CascadeType.ALL: Lưu Order sẽ tự động lưu luôn các OrderItem bên trong.
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<OrderItem> items = new ArrayList<>();

    public Order() {
    }

    // Hàm tiện ích giúp gắn 1 OrderItem vào Order này đúng chuẩn JPA 2 chiều
    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }
}
