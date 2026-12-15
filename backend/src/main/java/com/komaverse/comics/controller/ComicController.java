package com.komaverse.comics.controller;

import com.komaverse.comics.dto.ComicRequest;
import com.komaverse.comics.model.Comic;
import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.ComicRepository;
import com.komaverse.comics.service.TokenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * API QUẢN LÝ TRUYỆN TRANH (/api/comics).
 *
 * - Ai cũng có thể xem danh sách truyện, lọc thể loại, tìm kiếm và xem chi tiết.
 * - Chỉ tài khoản ADMIN mới được phép thêm mới, sửa, xóa truyện và upload ảnh bìa.
 */
@RestController
@RequestMapping("/api/comics")
public class ComicController {

    private static final Set<String> ALLOWED_EXT = Set.of(".png", ".jpg", ".jpeg", ".webp", ".gif");

    private final ComicRepository comicRepository;
    private final TokenService tokenService;

    public ComicController(ComicRepository comicRepository, TokenService tokenService) {
        this.comicRepository = comicRepository;
        this.tokenService = tokenService;
    }

    /**
     * Lấy danh sách truyện (có hỗ trợ tìm kiếm theo từ khóa và lọc theo thể loại).
     * Ví dụ: GET /api/comics?category=Manga&q=One
     */
    @GetMapping
    public List<Comic> listComics(
            @RequestParam(required = false) String category,
            @RequestParam(name = "q", required = false) String keyword
    ) {
        return comicRepository.searchComics(category, keyword);
    }

    /** Lấy danh sách các thể loại hiện có trong cửa hàng */
    @GetMapping("/categories")
    public List<String> listCategories() {
        return comicRepository.findAllCategories();
    }

    /** Danh sách ảnh bìa có sẵn để Admin chọn nhanh khi thêm truyện */
    @GetMapping("/cover-presets")
    public List<String> listCoverPresets() {
        return List.of(
                "/api/covers/one-piece.png",
                "/api/covers/spider-verse.png",
                "/api/covers/conan.png",
                "/api/covers/chainsaw-man.png",
                "/api/covers/batman.png",
                "/api/covers/neon-samurai.png",
                "/api/covers/spy-family.png",
                "/api/covers/jujutsu.png",
                "/api/covers/doraemon.png",
                "/api/covers/dune.png",
                "/api/covers/monster.png",
                "/api/covers/frieren.png",
                "/api/covers/default-comic.png"
        );
    }

    /** Xem chi tiết 1 cuốn truyện theo ID */
    @GetMapping("/{id}")
    public Comic getComic(@PathVariable Long id) {
        return comicRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy truyện"));
    }

    /**
     * Upload file ảnh bìa từ máy tính (Chỉ ADMIN).
     * Lưu ảnh vào thư mục uploads/covers/ và trả về đường dẫn /api/covers/...
     */
    @PostMapping(value = "/upload-cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadCover(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam("file") MultipartFile file
    ) {
        requireAdmin(authHeader);

        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn file ảnh");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String ext = ".png";
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx >= 0) {
            ext = originalName.substring(dotIdx);
        }
        if (!ALLOWED_EXT.contains(ext)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc GIF"
            );
        }

        try {
            Path uploadDir = Paths.get("uploads", "covers");
            Files.createDirectories(uploadDir);
            String filename = "cover-" + UUID.randomUUID() + ext;
            Path target = uploadDir.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            return Map.of("coverUrl", "/api/covers/" + filename);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể lưu ảnh bìa");
        }
    }

    /** Thêm truyện mới (Chỉ ADMIN) */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Comic createComic(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody ComicRequest request
    ) {
        requireAdmin(authHeader);
        Comic comic = new Comic();
        applyRequest(comic, request);
        return comicRepository.save(comic);
    }

    /** Cập nhật thông tin truyện (Chỉ ADMIN) */
    @PutMapping("/{id}")
    public Comic updateComic(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody ComicRequest request
    ) {
        requireAdmin(authHeader);
        Comic comic = comicRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy truyện"));
        applyRequest(comic, request);
        return comicRepository.save(comic);
    }

    /** Xóa truyện (Chỉ ADMIN) */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComic(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        requireAdmin(authHeader);
        if (!comicRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy truyện");
        }
        comicRepository.deleteById(id);
    }

    /** Hàm kiểm tra quyền Admin */
    private void requireAdmin(String authHeader) {
        User user = tokenService.extractUserFromHeader(authHeader)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"));
        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ tài khoản Admin mới được thao tác này");
        }
    }

    /** Đổ dữ liệu từ DTO vào Entity Comic */
    private void applyRequest(Comic comic, ComicRequest req) {
        comic.setTitle(req.getTitle().trim());
        comic.setAuthor(req.getAuthor().trim());
        comic.setPublisher(req.getPublisher() != null ? req.getPublisher().trim() : "NXB KomaVerse");
        comic.setCategory(req.getCategory().trim());
        comic.setVolume(req.getVolume() != null ? req.getVolume().trim() : "Tập 1");
        comic.setPrice(req.getPrice());
        comic.setOriginalPrice(req.getOriginalPrice());
        comic.setStock(req.getStock() != null ? req.getStock() : 50);
        comic.setRating(req.getRating() != null ? req.getRating() : 4.8);
        comic.setBadge(req.getBadge());
        comic.setFeatured(Boolean.TRUE.equals(req.getFeatured()));
        comic.setCoverUrl(
                (req.getCoverUrl() != null && !req.getCoverUrl().isBlank())
                        ? req.getCoverUrl().trim()
                        : "/api/covers/default-comic.png"
        );
        comic.setDescription(req.getDescription());
    }
}
