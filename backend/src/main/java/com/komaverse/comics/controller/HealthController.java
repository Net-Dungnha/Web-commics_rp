package com.komaverse.comics.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * API KIỂM TRA TRẠNG THÁI SERVER (/api/health).
 * Docker Compose dùng endpoint này để biết Backend đã khởi động xong chưa.
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "service", "KomaVerse Comics API"
        );
    }
}
