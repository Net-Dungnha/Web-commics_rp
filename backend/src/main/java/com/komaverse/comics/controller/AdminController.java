package com.komaverse.comics.controller;

import com.komaverse.comics.model.Comic;
import com.komaverse.comics.model.Order;
import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.ComicRepository;
import com.komaverse.comics.repository.OrderRepository;
import com.komaverse.comics.repository.UserRepository;
import com.komaverse.comics.service.TokenService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.util.*;

/**
 * API DÀNH RIÊNG CHO TRANG ADMIN (/api/admin).
 *
 * Bao gồm:
 * - GET /api/admin/stats                 : Số liệu thống kê tổng quan cho Dashboard
 * - GET /api/admin/db/overview           : Xem cấu trúc các bảng trong cơ sở dữ liệu
 * - GET /api/admin/db/tables/{tableName} : Xem trước dữ liệu trực tiếp trong từng bảng MySQL/H2
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    // Danh sách trắng các bảng được phép xem (chống SQL Injection tuyệt đối)
    private static final List<String> ALLOWED_TABLES = List.of("comics", "users", "orders", "order_items");

    private final ComicRepository comicRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final TokenService tokenService;
    private final JdbcTemplate jdbcTemplate;

    public AdminController(
            ComicRepository comicRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            TokenService tokenService,
            JdbcTemplate jdbcTemplate
    ) {
        this.comicRepository = comicRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.tokenService = tokenService;
        this.jdbcTemplate = jdbcTemplate;
    }

    /** Trả về số liệu tổng quan cho trang Dashboard Admin */
    @GetMapping("/stats")
    public Map<String, Object> getStats(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        requireAdmin(authHeader);

        List<Comic> comics = comicRepository.findAll();
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();

        BigDecimal totalRevenue = orders.stream()
                .filter(o -> !"CANCELLED".equalsIgnoreCase(o.getStatus()))
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalStock = comics.stream().mapToInt(c -> c.getStock() != null ? c.getStock() : 0).sum();
        long activeOrders = orders.stream()
                .filter(o -> "CONFIRMED".equalsIgnoreCase(o.getStatus()) || "SHIPPING".equalsIgnoreCase(o.getStatus()))
                .count();

        // Thống kê số đầu truyện và tồn kho theo từng thể loại
        Map<String, Map<String, Object>> categoryMap = new LinkedHashMap<>();
        for (Comic c : comics) {
            String cat = c.getCategory() != null ? c.getCategory() : "Khác";
            categoryMap.computeIfAbsent(cat, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("category", k);
                m.put("count", 0);
                m.put("stock", 0);
                return m;
            });
            Map<String, Object> entry = categoryMap.get(cat);
            entry.put("count", ((Integer) entry.get("count")) + 1);
            entry.put("stock", ((Integer) entry.get("stock")) + (c.getStock() != null ? c.getStock() : 0));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRevenue", totalRevenue);
        result.put("totalOrders", orders.size());
        result.put("activeOrders", activeOrders);
        result.put("totalComics", comics.size());
        result.put("totalStock", totalStock);
        result.put("totalUsers", userRepository.count());
        result.put("categoryStats", new ArrayList<>(categoryMap.values()));
        result.put("recentOrders", orders.stream().limit(5).toList());
        return result;
    }

    /** Xem tổng quan lược đồ cơ sở dữ liệu (tên DB, danh sách bảng, số dòng, cấu trúc cột) */
    @GetMapping("/db/overview")
    public Map<String, Object> getDatabaseOverview(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        requireAdmin(authHeader);

        String databaseProduct = "Unknown";
        String catalogName = "comics_store";
        List<Map<String, Object>> tables = new ArrayList<>();

        try (Connection conn = Objects.requireNonNull(jdbcTemplate.getDataSource()).getConnection()) {
            DatabaseMetaData meta = conn.getMetaData();
            databaseProduct = meta.getDatabaseProductName() + " " + meta.getDatabaseProductVersion();
            if (conn.getCatalog() != null) {
                catalogName = conn.getCatalog();
            }

            for (String table : ALLOWED_TABLES) {
                Long rowCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM " + table, Long.class);
                List<Map<String, Object>> columns = inspectColumns(meta, conn.getCatalog(), table);

                Map<String, Object> tInfo = new LinkedHashMap<>();
                tInfo.put("name", table);
                tInfo.put("rowCount", rowCount != null ? rowCount : 0);
                tInfo.put("columns", columns);
                tables.add(tInfo);
            }
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc được thông tin CSDL");
        }

        List<Map<String, String>> relations = List.of(
                Map.of("from", "orders.user_id", "to", "users.id", "type", "N - 1 (Khách đặt nhiều đơn)"),
                Map.of("from", "order_items.order_id", "to", "orders.id", "type", "N - 1 (1 đơn có nhiều truyện)"),
                Map.of("from", "order_items.comic_id", "to", "comics.id", "type", "N - 1 (Tham chiếu đầu truyện)")
        );

        return Map.of(
                "engine", databaseProduct,
                "database", catalogName,
                "tables", tables,
                "relations", relations
        );
    }

    /** Xem dữ liệu thật của một bảng (tối đa 100 dòng mới nhất) */
    @GetMapping("/db/tables/{tableName}")
    public Map<String, Object> getTableRows(
            @PathVariable String tableName,
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        requireAdmin(authHeader);

        String normalized = tableName.toLowerCase().trim();
        if (!ALLOWED_TABLES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bảng không tồn tại hoặc không được phép xem");
        }

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT * FROM " + normalized + " ORDER BY id DESC LIMIT 100"
        );

        // Che mật khẩu mã hóa khi hiển thị bảng users để đảm bảo an toàn
        if ("users".equals(normalized)) {
            for (Map<String, Object> row : rows) {
                for (String key : new ArrayList<>(row.keySet())) {
                    if (key.equalsIgnoreCase("password_hash")) {
                        row.put(key, "•••••••• (BCrypt)");
                    }
                }
            }
        }

        List<String> columns = rows.isEmpty()
                ? List.of()
                : new ArrayList<>(rows.get(0).keySet());

        return Map.of(
                "tableName", normalized,
                "columns", columns,
                "rows", rows
        );
    }

    private List<Map<String, Object>> inspectColumns(DatabaseMetaData meta, String catalog, String table)
            throws Exception {
        List<Map<String, Object>> cols = new ArrayList<>();
        Set<String> pkCols = new HashSet<>();

        try (ResultSet pkRs = meta.getPrimaryKeys(catalog, null, table)) {
            while (pkRs.next()) {
                pkCols.add(pkRs.getString("COLUMN_NAME").toLowerCase());
            }
        }
        // Fallback cho H2 (chữ hoa)
        if (pkCols.isEmpty()) {
            try (ResultSet pkRs = meta.getPrimaryKeys(catalog, null, table.toUpperCase())) {
                while (pkRs.next()) {
                    pkCols.add(pkRs.getString("COLUMN_NAME").toLowerCase());
                }
            }
        }

        try (ResultSet colRs = meta.getColumns(catalog, null, table, null)) {
            while (colRs.next()) {
                cols.add(buildColInfo(colRs, pkCols));
            }
        }
        if (cols.isEmpty()) {
            try (ResultSet colRs = meta.getColumns(catalog, null, table.toUpperCase(), null)) {
                while (colRs.next()) {
                    cols.add(buildColInfo(colRs, pkCols));
                }
            }
        }
        return cols;
    }

    private Map<String, Object> buildColInfo(ResultSet rs, Set<String> pkCols) throws Exception {
        String colName = rs.getString("COLUMN_NAME");
        String typeName = rs.getString("TYPE_NAME");
        int size = rs.getInt("COLUMN_SIZE");
        boolean nullable = rs.getInt("NULLABLE") == DatabaseMetaData.columnNullable;

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("name", colName.toLowerCase());
        map.put("type", typeName + "(" + size + ")");
        map.put("nullable", nullable);
        map.put("primaryKey", pkCols.contains(colName.toLowerCase()));
        return map;
    }

    private void requireAdmin(String authHeader) {
        User user = tokenService.extractUserFromHeader(authHeader)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"));
        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ tài khoản Admin mới có quyền truy cập");
        }
    }
}
