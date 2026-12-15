package com.komaverse.comics;

import com.komaverse.comics.repository.ComicRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * BÀI TEST KIỂM TRA CƠ BẢN CHO BACKEND.
 * Đảm bảo ứng dụng Spring Boot khởi động thành công và tự động nạp sẵn dữ liệu truyện mẫu.
 */
@SpringBootTest
class ComicsApplicationTests {

    @Autowired
    private ComicRepository comicRepository;

    @Test
    void contextLoadsAndSeedsComics() {
        assertThat(comicRepository.count()).isGreaterThanOrEqualTo(12);
    }
}
