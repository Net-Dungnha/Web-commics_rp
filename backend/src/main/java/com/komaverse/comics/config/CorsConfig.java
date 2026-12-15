package com.komaverse.comics.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CẤU HÌNH CORS VÀ ĐƯỜNG DẪN ẢNH TĨNH.
 *
 * 1. CORS (Cross-Origin Resource Sharing):
 *    Cho phép trình duyệt chạy React Native Web (cổng 3000, 8081, 19006...)
 *    gọi được API sang Backend (cổng 8080) mà không bị trình duyệt chặn.
 *
 * 2. Ảnh bìa truyện:
 *    - Ưu tiên tìm ảnh người dùng vừa upload trong thư mục "uploads/covers/"
 *    - Nếu không có thì lấy ảnh bìa có sẵn trong "resources/static/covers/"
 *    Cả 2 đều truy cập qua đường dẫn /api/covers/ten-anh.png.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/api/covers/**")
                .addResourceLocations("file:uploads/covers/", "classpath:/static/covers/");
    }
}
