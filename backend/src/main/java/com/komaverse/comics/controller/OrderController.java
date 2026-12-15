package com.komaverse.comics.controller;

import com.komaverse.comics.dto.CreateOrderRequest;
import com.komaverse.comics.model.Comic;
import com.komaverse.comics.model.Order;
import com.komaverse.comics.model.OrderItem;
import com.komaverse.comics.model.User;
import com.komaverse.comics.repository.ComicRepository;
import com.komaverse.comics.repository.OrderRepository;
import com.komaverse.comics.service.TokenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

/**
 * API ĐƠN HÀNG (/api/orders).
 *
 * - POST  /api/orders             : Tạo đơn hàng mới từ giỏ hàng và tự động trừ số lượng tồn kho
 * - GET   /api/orders/my          : Xem lịch sử đơn hàng của tài khoản đang đăng nhập
 * - PATCH /api/orders/{id}/status : Admin cập nhật trạng thái xử lý đơn hàng
 */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private static final Set<String> VALID_STATUSES = Set.of("CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED");

    private final OrderRepository orderRepository;
    private final ComicRepository comicRepository;
    private final TokenService tokenService;

    public OrderController(
            OrderRepository orderRepository,
            ComicRepository comicRepository,
            TokenService tokenService
    ) {
        this.orderRepository = orderRepository;
        this.comicRepository = comicRepository;
        this.tokenService = tokenService;
    }

    /**
     * Đặt hàng: @Transactional đảm bảo nếu có lỗi (ví dụ hết hàng) thì toàn bộ thay đổi kho sẽ được hoàn tác.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Order createOrder(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        Long userId = tokenService.extractUserFromHeader(authHeader)
                .map(User::getId)
                .orElse(null);

        Order order = new Order();
        order.setUserId(userId);
        order.setOrderCode(generateOrderCode());
        order.setCustomerName(request.getCustomerName().trim());
        order.setPhone(request.getPhone().trim());
        order.setShippingAddress(request.getShippingAddress().trim());
        order.setPaymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "COD");
        order.setNote(request.getNote());
        order.setStatus("CONFIRMED");

        BigDecimal total = BigDecimal.ZERO;

        for (CreateOrderRequest.OrderItemRequest itemReq : request.getItems()) {
            Comic comic = comicRepository.findById(itemReq.getComicId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Truyện #" + itemReq.getComicId() + " không tồn tại"
                    ));

            if (comic.getStock() < itemReq.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Truyện \"" + comic.getTitle() + "\" chỉ còn " + comic.getStock() + " cuốn trong kho"
                );
            }

            comic.setStock(comic.getStock() - itemReq.getQuantity());
            comicRepository.save(comic);

            OrderItem item = new OrderItem();
            item.setComicId(comic.getId());
            item.setComicTitle(comic.getTitle());
            item.setCoverUrl(comic.getCoverUrl());
            item.setUnitPrice(comic.getPrice());
            item.setQuantity(itemReq.getQuantity());
            order.addItem(item);

            BigDecimal lineTotal = comic.getPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity()));
            total = total.add(lineTotal);
        }

        BigDecimal shippingFee = total.compareTo(BigDecimal.valueOf(200_000)) >= 0
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(25_000);
        order.setTotalAmount(total.add(shippingFee));

        return orderRepository.save(order);
    }

    /** Xem lịch sử đơn hàng (nếu là Admin xem được tất cả, Khách hàng xem đơn của mình) */
    @GetMapping("/my")
    public List<Order> getMyOrders(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        User user = tokenService.extractUserFromHeader(authHeader)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để xem lịch sử đơn hàng"
                ));

        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            return orderRepository.findAllByOrderByCreatedAtDesc();
        }
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    /** Cập nhật trạng thái đơn hàng (Chỉ ADMIN) */
    @PatchMapping("/{id}/status")
    public Order updateOrderStatus(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> body
    ) {
        User user = tokenService.extractUserFromHeader(authHeader)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"));
        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Admin mới được cập nhật đơn hàng");
        }

        String nextStatus = body.getOrDefault("status", "").toUpperCase().trim();
        if (!VALID_STATUSES.contains(nextStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái đơn hàng không hợp lệ");
        }

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        order.setStatus(nextStatus);
        return orderRepository.save(order);
    }

    private String generateOrderCode() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        int randomPart = ThreadLocalRandom.current().nextInt(1000, 9999);
        return "KM-" + datePart + "-" + randomPart;
    }
}
