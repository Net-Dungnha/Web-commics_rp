package com.komaverse.comics.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * BẢNG "comics" TRONG CƠ SỞ DỮ LIỆU.
 *
 * Mỗi đối tượng Comic đại diện cho 1 cuốn truyện tranh (hoặc tập truyện) đang bán trong cửa hàng.
 * Nhờ @Entity, Hibernate/JPA tự động biến class này thành bảng dữ liệu SQL.
 */
@Entity
@Table(name = "comics")
public class Comic {

    // Khóa chính (ID tự động tăng 1, 2, 3...)
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Tên bộ truyện (ví dụ: "One Piece - Tập 108")
    @Column(nullable = false)
    private String title;

    // Tác giả hoặc họa sĩ (ví dụ: "Eiichiro Oda")
    @Column(nullable = false)
    private String author;

    // Nhà xuất bản (ví dụ: "NXB Kim Đồng", "Marvel Comics")
    private String publisher;

    // Thể loại chính (ví dụ: "Manga", "Siêu anh hùng", "Trinh thám", "Hài hước", "Sci-Fi")
    @Column(nullable = false)
    private String category;

    // Số tập phát hành (ví dụ: "Tập 108" hoặc "Issue #1")
    private String volume;

    // Giá bán hiện tại (VNĐ - dùng BigDecimal để tính tiền chính xác, không bị sai số lẻ)
    @Column(nullable = false, precision = 12, scale = 0)
    private BigDecimal price;

    // Giá gốc trước khi giảm (nếu lớn hơn price thì giao diện sẽ hiện nhãn giảm giá %)
    @Column(precision = 12, scale = 0)
    private BigDecimal originalPrice;

    // Số lượng tồn kho
    @Column(nullable = false)
    private Integer stock = 50;

    // Điểm đánh giá trung bình (ví dụ: 4.9 / 5.0)
    private Double rating = 4.8;

    // Nhãn nổi bật trên bìa (ví dụ: "HOT", "MỚI", "LIMITED", hoặc null)
    private String badge;

    // Đánh dấu truyện nổi bật để hiện trên Banner lớn ở trang chủ
    private Boolean featured = false;

    // Đường dẫn ảnh bìa (ví dụ: "/api/covers/one-piece.png")
    @Column(length = 500)
    private String coverUrl;

    // Mô tả tóm tắt nội dung truyện (TEXT để chứa được đoạn văn dài)
    @Column(columnDefinition = "TEXT")
    private String description;

    // Thời điểm thêm truyện vào hệ thống
    private LocalDateTime createdAt = LocalDateTime.now();

    // Constructor rỗng bắt buộc phải có cho JPA
    public Comic() {
    }

    // --- Các hàm Getter và Setter để đọc / gán giá trị cho từng trường ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }

    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getVolume() { return volume; }
    public void setVolume(String volume) { this.volume = volume; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public BigDecimal getOriginalPrice() { return originalPrice; }
    public void setOriginalPrice(BigDecimal originalPrice) { this.originalPrice = originalPrice; }

    public Integer getStock() { return stock; }
    public void setStock(Integer stock) { this.stock = stock; }

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }

    public Boolean getFeatured() { return featured; }
    public void setFeatured(Boolean featured) { this.featured = featured; }

    public String getCoverUrl() { return coverUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
