package com.foodorder.service;

import com.foodorder.dto.CartItemRequest;
import com.foodorder.dto.CartResponse;
import com.foodorder.entity.Cart;
import com.foodorder.entity.CartItem;
import com.foodorder.entity.MenuItem;
import com.foodorder.entity.User;
import com.foodorder.exception.UserNotFoundException;
import com.foodorder.repository.CartItemRepository;
import com.foodorder.repository.CartRepository;
import com.foodorder.repository.MenuItemRepository;
import com.foodorder.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartService {

    private static final Logger logger = LoggerFactory.getLogger(CartService.class);

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final MenuItemRepository menuItemRepository;

    @Transactional
    public CartResponse addToCart(Long userId, CartItemRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        MenuItem menuItem = menuItemRepository.findById(request.getMenuItemId())
                .orElseThrow(() -> new RuntimeException("Menu item not found: " + request.getMenuItemId()));

        Cart cart = cartRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Cart newCart = Cart.builder().user(user).build();
                    return cartRepository.save(newCart);
                });

        Optional<CartItem> existingItem = cartItemRepository.findByCartIdAndMenuItemId(cart.getId(), menuItem.getId());

        if (existingItem.isPresent()) {
            CartItem item = existingItem.get();
            item.setQuantity(item.getQuantity() + request.getQuantity());
            cartItemRepository.save(item);
        } else {
            CartItem newItem = CartItem.builder()
                    .cart(cart)
                    .menuItem(menuItem)
                    .quantity(request.getQuantity())
                    .build();
            cartItemRepository.save(newItem);
        }

        logger.debug("Item added to cart for user: {}", userId);
        return getCart(userId);
    }

    @Transactional
    public CartResponse updateCartItem(Long userId, Long cartItemId, Integer quantity) {
        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found: " + cartItemId));

        if (quantity <= 0) {
            item.getCart().getItems().removeIf(ci -> ci.getId().equals(cartItemId));
            cartItemRepository.delete(item);
        } else {
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }

        return getCart(userId);
    }

    @Transactional
    public CartResponse removeFromCart(Long userId, Long cartItemId) {
        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found: " + cartItemId));
        
        item.getCart().getItems().removeIf(ci -> ci.getId().equals(cartItemId));
        cartItemRepository.delete(item);
        
        logger.debug("Removed cart item {} for user: {}", cartItemId, userId);
        return getCart(userId);
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        Optional<Cart> cartOpt = cartRepository.findByUserId(userId);

        if (cartOpt.isEmpty()) {
            return CartResponse.builder()
                    .items(List.of())
                    .totalAmount(BigDecimal.ZERO)
                    .build();
        }

        Cart cart = cartOpt.get();
        // Re-fetch cart items freshly
        Cart freshCart = cartRepository.findById(cart.getId()).orElse(cart);

        List<CartResponse.CartItemResponse> itemResponses = freshCart.getItems().stream()
                .map(ci -> CartResponse.CartItemResponse.builder()
                        .cartItemId(ci.getId())
                        .menuItemId(ci.getMenuItem().getId())
                        .menuItemName(ci.getMenuItem().getName())
                        .menuItemImage(ci.getMenuItem().getImageUrl())
                        .price(ci.getMenuItem().getPrice())
                        .quantity(ci.getQuantity())
                        .subtotal(ci.getMenuItem().getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())))
                        .build())
                .collect(Collectors.toList());

        BigDecimal total = itemResponses.stream()
                .map(CartResponse.CartItemResponse::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CartResponse.builder()
                .cartId(freshCart.getId())
                .items(itemResponses)
                .totalAmount(total)
                .build();
    }

    @Transactional
    public void clearCart(Long userId) {
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });
        logger.debug("Cart cleared for user: {}", userId);
    }
}
