package com.komaverse.comics.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * BẢNG "order_items" TRONG CƠ SỞ DỮ LIỆU.
 *
 * Lưu chi tiết từng dòng sản phẩm trong một đơn hàng:
 * mua truyện gì, giá tại thời điểm mua là bao nhiêu, số lượng mấy cuốn.
 */
@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Liên kết ngược lại với đơn hàng cha.
    // @JsonIgnore để tránh vòng lặp vô tận khi Spring chuyển Order -> OrderItem -> Order thành JSON.
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    private Long comicId;

    // Lưu lại tên và ảnh bìa tại thời điểm mua (đề phòng sau này shop có sửa/xóa truyện thì lịch sử vẫn còn)
    @Column(nullable = false)
    private String comicTitle;

    private String coverUrl;

    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private Integer quantity;

    public OrderItem() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }

    public Long getComicId() { return comicId; }
    public void setComicId(Long comicId) { this.comicId = comicId; }

    public String getComicTitle() { return comicTitle; }
    public void setComicTitle(String comicTitle) { this.comicTitle = comicTitle; }

    public String getCoverUrl() { return coverUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
}
