package com.komaverse.comics.config;

import com.komaverse.comics.model.Comic;
import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.ComicRepository;
import com.komaverse.comics.repository.UserRepository;
import com.komaverse.comics.service.TokenService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * TỰ ĐỘNG NẠP DỮ LIỆU MẪU KHI KHỞI ĐỘNG ỨNG DỤNG.
 *
 * Nếu cơ sở dữ liệu còn trống (lần đầu chạy), class này sẽ tự tạo:
 * 1. Tài khoản mẫu (1 Admin + 1 Khách hàng) để bạn thử đăng nhập ngay.
 * 2. 12 bộ truyện tranh đa dạng thể loại (Manga, Siêu anh hùng, Trinh thám, Sci-Fi, Đời thường).
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final ComicRepository comicRepository;
    private final UserRepository userRepository;
    private final TokenService tokenService;

    public DataSeeder(ComicRepository comicRepository,
                      UserRepository userRepository,
                      TokenService tokenService) {
        this.comicRepository = comicRepository;
        this.userRepository = userRepository;
        this.tokenService = tokenService;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedComics();
    }

    private void seedUsers() {
        if (userRepository.count() > 0) {
            return;
        }

        User admin = new User();
        admin.setFullName("Quản trị KomaVerse");
        admin.setEmail("admin@komaverse.vn");
        admin.setPasswordHash(tokenService.hashPassword("admin123"));
        admin.setRole("ADMIN");

        User reader = new User();
        reader.setFullName("Minh Anh (Độc giả)");
        reader.setEmail("reader@komaverse.vn");
        reader.setPasswordHash(tokenService.hashPassword("reader123"));
        reader.setRole("CUSTOMER");

        userRepository.saveAll(List.of(admin, reader));
    }

    private void seedComics() {
        if (comicRepository.count() > 0) {
            return;
        }

        List<Comic> samples = List.of(
                createComic(
                        "One Piece - Hành Trình Tân Thế Giới",
                        "Eiichiro Oda",
                        "NXB Kim Đồng",
                        "Manga",
                        "Tập 108",
                        35000, 42000, 80, 4.9, "HOT", true,
                        "/api/covers/one-piece.png",
                        "Băng Mũ Rơm đặt chân lên hòn đảo tương lai Egghead và đối đầu với những bí mật lớn nhất của Chính Phủ Thế Giới. Phiên bản bìa cán mờ kèm bookmark độc quyền."
                ),
                createComic(
                        "Spider-Man: Across The Inkverse",
                        "Brian Michael Bendis",
                        "Marvel Comics",
                        "Siêu anh hùng",
                        "Issue #12",
                        145000, 175000, 32, 4.9, "LIMITED", true,
                        "/api/covers/spider-verse.png",
                        "Miles Morales du hành qua đa vũ trụ truyện tranh với nét vẽ pop-art rực rỡ, đối mặt với hội Nhện toàn cầu để bảo vệ thế giới của mình."
                ),
                createComic(
                        "Thám Tử Lừng Danh Conan",
                        "Gosho Aoyama",
                        "NXB Kim Đồng",
                        "Trinh thám",
                        "Tập 104",
                        28000, 32000, 120, 4.8, "BÁN CHẠY", false,
                        "/api/covers/conan.png",
                        "Những vụ án hóc búa liên tiếp nổ ra tại Tokyo và manh mối mới về Tổ Chức Áo Đen dần hé lộ qua suy luận sắc bén của Conan."
                ),
                createComic(
                        "Chainsaw Man - Quỷ Cưa",
                        "Tatsuki Fujimoto",
                        "NXB Trẻ",
                        "Manga",
                        "Tập 16",
                        48000, 55000, 45, 4.9, "HOT", true,
                        "/api/covers/chainsaw-man.png",
                        "Denji tiếp tục cuộc chiến sinh tồn giữa lòng thành phố đầy rẫy ác quỷ với nhịp truyện điện ảnh nghẹt thở và những cú twist không thể đoán trước."
                ),
                createComic(
                        "Batman: Đêm Trường Gotham",
                        "Scott Snyder",
                        "DC Comics",
                        "Siêu anh hùng",
                        "Bìa Cứng",
                        220000, 260000, 18, 4.9, "LIMITED", false,
                        "/api/covers/batman.png",
                        "Hội đồng Cú trỗi dậy từ bóng tối Gotham, đẩy Hiệp Sĩ Bóng Đêm vào thử thách tâm lý khắc nghiệt nhất lịch sử. Ấn bản bìa cứng in màu toàn bộ."
                ),
                createComic(
                        "Cyberpunk 2099: Neon Samurai",
                        "Kenji Sato",
                        "Dark Horse",
                        "Sci-Fi",
                        "Vol. 01",
                        115000, 130000, 27, 4.7, "MỚI", false,
                        "/api/covers/neon-samurai.png",
                        "Trong thành phố Neo-Tokyo ngập tràn ánh đèn neon năm 2099, một cựu kiếm sĩ nửa người nửa máy truy tìm ký ức bị đánh cắp."
                ),
                createComic(
                        "Spy x Family - Gia Đình Điệp Viên",
                        "Tatsuya Endo",
                        "NXB Kim Đồng",
                        "Hài hước",
                        "Tập 13",
                        35000, 40000, 95, 4.9, "BÁN CHẠY", false,
                        "/api/covers/spy-family.png",
                        "Điệp viên Twilight, sát thủ Yor và cô bé đọc suy nghĩ Anya lại vướng vào tình huống dở khóc dở cười khi đi cắm trại cùng trường Eden."
                ),
                createComic(
                        "Jujutsu Kaisen - Chú Thuật Hồi Chiến",
                        "Gege Akutami",
                        "NXB Kim Đồng",
                        "Manga",
                        "Tập 26",
                        38000, 45000, 64, 4.8, "HOT", false,
                        "/api/covers/jujutsu.png",
                        "Trận quyết chiến tối thượng tại Shinjuku bùng nổ với những lãnh địa và chú thuật mạnh mẽ nhất từ trước đến nay."
                ),
                createComic(
                        "Doraemon - Tuyển Tập Màu Độc Bản",
                        "Fujiko F. Fujio",
                        "NXB Kim Đồng",
                        "Hài hước",
                        "Bản Đặc Biệt",
                        65000, 75000, 70, 5.0, "KINH ĐIỂN", false,
                        "/api/covers/doraemon.png",
                        "Những chuyến phiêu lưu kỳ thú cùng bảo bối thần kỳ của chú mèo máy Doraemon và nhóm bạn Nobita được phục chế màu sắc rực rỡ."
                ),
                createComic(
                        "Dune: Hành Tinh Cát - Graphic Novel",
                        "Frank Herbert & Raúl Allén",
                        "Abrams ComicArts",
                        "Sci-Fi",
                        "Quyển 1",
                        245000, 290000, 15, 4.8, "MỚI", false,
                        "/api/covers/dune.png",
                        "Chuyển thể tiểu thuyết khoa học viễn tưởng kinh điển thành truyện tranh nghệ thuật với khung hình sa mạc Arrakis choáng ngợp."
                ),
                createComic(
                        "Monster - Quái Vật Không Tên",
                        "Naoki Urasawa",
                        "NXB Trẻ",
                        "Trinh thám",
                        "Tập 01 (Deluxe)",
                        120000, 140000, 24, 5.0, "KINH ĐIỂN", false,
                        "/api/covers/monster.png",
                        "Bác sĩ Kenzo Tenma đánh đổi sự nghiệp để cứu sống một cậu bé, không ngờ 9 năm sau cậu bé ấy trở thành kẻ sát nhân lạnh lùng nhất nước Đức."
                ),
                createComic(
                        "Frieren: Pháp Sư Tiễn Táng",
                        "Kanehito Yamada",
                        "NXB Kim Đồng",
                        "Manga",
                        "Tập 12",
                        42000, 48000, 52, 4.9, "MỚI", false,
                        "/api/covers/frieren.png",
                        "Hành trình lắng đọng của nàng tiên Frieren đi tìm ý nghĩa của ký ức và tình bạn sau khi nhóm anh hùng đánh bại Quỷ Vương."
                )
        );

        comicRepository.saveAll(samples);
    }

    private Comic createComic(
            String title,
            String author,
            String publisher,
            String category,
            String volume,
            long price,
            long originalPrice,
            int stock,
            double rating,
            String badge,
            boolean featured,
            String coverUrl,
            String description
    ) {
        Comic comic = new Comic();
        comic.setTitle(title);
        comic.setAuthor(author);
        comic.setPublisher(publisher);
        comic.setCategory(category);
        comic.setVolume(volume);
        comic.setPrice(BigDecimal.valueOf(price));
        comic.setOriginalPrice(BigDecimal.valueOf(originalPrice));
        comic.setStock(stock);
        comic.setRating(rating);
        comic.setBadge(badge);
        comic.setFeatured(featured);
        comic.setCoverUrl(coverUrl);
        comic.setDescription(description);
        return comic;
    }
}
