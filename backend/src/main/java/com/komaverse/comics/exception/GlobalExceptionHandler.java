package com.komaverse.comics.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * TRÌNH XỬ LÝ LỖI TẬP TRUNG.
 *
 * Khi có lỗi xảy ra (ví dụ: nhập thiếu email, truyện không tồn tại, hết hàng...),
 * class này tự động chuyển lỗi thành JSON dễ hiểu: { "message": "..." }
 * để Frontend hiển thị thông báo tiếng Việt thân thiện cho người dùng.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationError(MethodArgumentNotValidException ex) {
        String firstMessage = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getDefaultMessage())
                .findFirst()
                .orElse("Dữ liệu gửi lên không hợp lệ");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("message", firstMessage));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatusException(ResponseStatusException ex) {
        String reason = ex.getReason() != null ? ex.getReason() : "Đã có lỗi xảy ra";
        return ResponseEntity.status(ex.getStatusCode())
                .body(Map.of("message", reason));
    }
}
