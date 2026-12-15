package com.komaverse.comics;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ĐÂY LÀ FILE KHỞI CHẠY CHÍNH CỦA BACKEND SPRING BOOT.
 *
 * Khi chạy project, Java sẽ tìm hàm main() ở đây đầu tiên,
 * sau đó Spring Boot tự động bật web server (cổng 8080),
 * kết nối cơ sở dữ liệu và mở các đường dẫn API (/api/...).
 */
@SpringBootApplication
public class ComicsApplication {

    public static void main(String[] args) {
        SpringApplication.run(ComicsApplication.class, args);
    }
}
