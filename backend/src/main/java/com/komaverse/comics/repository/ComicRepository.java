package com.komaverse.comics.repository;

import com.komaverse.comics.model.Comic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * REPOSITORY CHO BẢNG "comics".
 *
 * Chỉ cần kế thừa JpaRepository<Comic, Long>, Spring Data JPA sẽ tự động sinh sẵn
 * các hàm như: findAll(), findById(), save(), deleteById()... mà không cần viết SQL.
 */
public interface ComicRepository extends JpaRepository<Comic, Long> {

    // Lấy danh sách truyện được đánh dấu nổi bật (featured = true)
    List<Comic> findByFeaturedTrueOrderByIdDesc();

    /**
     * Tìm kiếm và lọc truyện theo từ khóa (tên truyện hoặc tác giả) và thể loại.
     * Nếu keyword hoặc category là null/rỗng thì bỏ qua điều kiện đó.
     */
    @Query("""
            SELECT c FROM Comic c
            WHERE (:category IS NULL OR :category = '' OR LOWER(c.category) = LOWER(:category))
              AND (:keyword IS NULL OR :keyword = ''
                   OR LOWER(c.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(c.author) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY c.featured DESC, c.id DESC
            """)
    List<Comic> searchComics(
            @Param("category") String category,
            @Param("keyword") String keyword
    );

    // Lấy danh sách tất cả các thể loại hiện có (không trùng lặp) để hiện lên thanh lọc
    @Query("SELECT DISTINCT c.category FROM Comic c ORDER BY c.category ASC")
    List<String> findAllCategories();
}
