package com.foodorder.service;

import com.foodorder.dto.OrderResponse;
import com.foodorder.email.EmailService;
import com.foodorder.entity.*;
import com.foodorder.exception.CartEmptyException;
import com.foodorder.exception.OrderNotFoundException;
import com.foodorder.exception.UserNotFoundException;
import com.foodorder.repository.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final Logger logger = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final CartService cartService;
    private final EmailService emailService;

    @Transactional
    public OrderResponse placeOrder(Long userId) {
        logger.info("Placing order for user: {}", userId);

        // Step 1: Get user from DB
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        // Step 2: Fetch cart from DB
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(CartEmptyException::new);

        // Step 3: Check if cart is not empty
        if (cart.getItems() == null || cart.getItems().isEmpty()) {
            throw new CartEmptyException();
        }

        // Step 4: Calculate total
        BigDecimal total = cart.getItems().stream()
                .map(item -> item.getMenuItem().getPrice()
                        .multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Step 5: Save order
        String deliveryAddress = user.getAddress() != null ? user.getAddress() : "Address not provided";

        Order order = Order.builder()
                .user(user)
                .totalAmount(total)
                .status(Order.OrderStatus.CONFIRMED)
                .deliveryAddress(deliveryAddress)
                .build();

        Order savedOrder = orderRepository.save(order);

        // Step 6: Save order items
        List<OrderItem> orderItems = cart.getItems().stream()
                .map(cartItem -> OrderItem.builder()
                        .order(savedOrder)
                        .menuItem(cartItem.getMenuItem())
                        .quantity(cartItem.getQuantity())
                        .price(cartItem.getMenuItem().getPrice())
                        .build())
                .collect(Collectors.toList());

        savedOrder.getOrderItems().addAll(orderItems);
        orderRepository.save(savedOrder);

        // Step 7: Clear cart
        cartService.clearCart(userId);

        // Step 8: Send confirmation email to user
        try {
            emailService.sendOrderConfirmationEmail(user, savedOrder);
        } catch (Exception e) {
            logger.warn("Order confirmation email failed: {}", e.getMessage());
        }

        // Step 9: Send email to delivery partner
        try {
            emailService.sendDeliveryPartnerEmail(user, savedOrder);
        } catch (Exception e) {
            logger.warn("Delivery partner email failed: {}", e.getMessage());
        }

        logger.info("Order placed successfully: #{} for user: {}", savedOrder.getId(), userId);
        return mapToOrderResponse(savedOrder);
    }

    @Transactional
    public OrderResponse cancelOrder(Long userId, Long orderId) {
        logger.info("Cancelling order #{} for user: {}", orderId, userId);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!order.getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized: Cannot cancel another user's order");
        }

        if (order.getStatus() == Order.OrderStatus.DELIVERED ||
            order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw new RuntimeException("Order cannot be cancelled in its current status: " + order.getStatus());
        }

        order.setStatus(Order.OrderStatus.CANCELLED);
        Order updated = orderRepository.save(order);

        User user = order.getUser();
        try {
            emailService.sendOrderCancellationEmail(user, updated);
        } catch (Exception e) {
            logger.warn("Order cancellation email failed: {}", e.getMessage());
        }

        logger.info("Order #{} cancelled for user: {}", orderId, userId);
        return mapToOrderResponse(updated);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getOrderHistory(Long userId) {
        logger.debug("Fetching order history for user: {}", userId);
        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return orders.stream().map(this::mapToOrderResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrdersAdmin() {
        logger.debug("Fetching all orders for admin");
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        return orders.stream().map(this::mapToOrderResponse).collect(Collectors.toList());
    }

    @Transactional
    public OrderResponse updateOrderStatusAdmin(Long orderId, Order.OrderStatus newStatus) {
        logger.info("Admin updating order #{} status to: {}", orderId, newStatus);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));
        order.setStatus(newStatus);
        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    private OrderResponse mapToOrderResponse(Order order) {
        List<OrderResponse.OrderItemResponse> itemResponses = order.getOrderItems().stream()
                .map(item -> OrderResponse.OrderItemResponse.builder()
                        .menuItemId(item.getMenuItem().getId())
                        .menuItemName(item.getMenuItem().getName())
                        .quantity(item.getQuantity())
                        .price(item.getPrice())
                        .subtotal(item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                        .restaurantId(item.getMenuItem().getRestaurant().getId())
                        .restaurantName(item.getMenuItem().getRestaurant().getName())
                        .build())
                .collect(Collectors.toList());

        return OrderResponse.builder()
                .orderId(order.getId())
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus())
                .deliveryAddress(order.getDeliveryAddress())
                .createdAt(order.getCreatedAt())
                .items(itemResponses)
                .build();
    }
}
