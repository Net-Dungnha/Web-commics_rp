package com.komaverse.comics.service;

import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

/**
 * DỊCH VỤ MÃ HÓA MẬT KHẨU VÀ TẠO TOKEN ĐĂNG NHẬP.
 *
 * Tại sao cần Token?
 * Khi người dùng đăng nhập thành công, server cấp cho họ một "vé thông hành" (token) có chữ ký số.
 * Ở các lần bấm mua hàng hoặc thêm truyện (Admin), app gửi kèm token này lên để server biết bạn là ai.
 */
@Service
public class TokenService {

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final UserRepository userRepository;
    private final byte[] secretKeyBytes;

    // Thời hạn token: 7 ngày (tính bằng giây)
    private static final long TOKEN_EXPIRY_SECONDS = 7L * 24 * 60 * 60;

    public TokenService(
            UserRepository userRepository,
            @Value("${app.auth.secret}") String secretKey
    ) {
        this.userRepository = userRepository;
        this.secretKeyBytes = secretKey.getBytes(StandardCharsets.UTF_8);
    }

    /** Mã hóa mật khẩu thô thành chuỗi BCrypt an toàn trước khi lưu vào DB */
    public String hashPassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    /** Kiểm tra mật khẩu người dùng nhập có khớp với mật khẩu đã mã hóa trong DB không */
    public boolean matchesPassword(String rawPassword, String encodedPassword) {
        return passwordEncoder.matches(rawPassword, encodedPassword);
    }

    /**
     * Tạo token có dạng: base64(userId:role:expiresAt).base64(chữ_ký_HMAC)
     */
    public String generateToken(User user) {
        long expiresAt = Instant.now().getEpochSecond() + TOKEN_EXPIRY_SECONDS;
        String payload = user.getId() + ":" + user.getRole() + ":" + expiresAt;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    /**
     * Đọc header "Authorization: Bearer <token>" từ request và trả về User tương ứng (nếu hợp lệ).
     */
    public Optional<User> extractUserFromHeader(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return Optional.empty();
        }
        String token = authHeader.substring(7).trim();
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return Optional.empty();
        }

        String encodedPayload = parts[0];
        String providedSignature = parts[1];
        String expectedSignature = sign(encodedPayload);

        // So sánh chữ ký theo thời gian hằng số để chống giả mạo token
        if (!MessageDigest.isEqual(
                providedSignature.getBytes(StandardCharsets.UTF_8),
                expectedSignature.getBytes(StandardCharsets.UTF_8))) {
            return Optional.empty();
        }

        try {
            String payload = new String(Base64.getUrlDecoder().decode(encodedPayload), StandardCharsets.UTF_8);
            String[] fields = payload.split(":");
            if (fields.length != 3) {
                return Optional.empty();
            }
            long userId = Long.parseLong(fields[0]);
            long expiresAt = Long.parseLong(fields[2]);

            // Kiểm tra xem token đã hết hạn chưa
            if (Instant.now().getEpochSecond() > expiresAt) {
                return Optional.empty();
            }
            return userRepository.findById(userId);
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKeyBytes, "HmacSHA256"));
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(rawHmac);
        } catch (Exception e) {
            throw new IllegalStateException("Không thể ký token xác thực", e);
        }
    }
}
