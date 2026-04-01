package com.foodorder.service;

import com.foodorder.dto.MenuItemRequest;
import com.foodorder.dto.RestaurantRequest;
import com.foodorder.entity.MenuItem;
import com.foodorder.entity.Restaurant;
import com.foodorder.repository.MenuItemRepository;
import com.foodorder.repository.RestaurantRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminService {

    private static final Logger logger = LoggerFactory.getLogger(AdminService.class);

    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;

    @Transactional
    public Restaurant addRestaurant(RestaurantRequest request) {
        logger.info("Admin adding restaurant: {}", request.getName());

        Restaurant restaurant = Restaurant.builder()
                .name(request.getName())
                .description(request.getDescription())
                .address(request.getAddress())
                .cuisine(request.getCuisine())
                .imageUrl(request.getImageUrl())
                .rating(0.0)
                .build();

        Restaurant saved = restaurantRepository.save(restaurant);
        logger.info("Restaurant added: {} (id={})", saved.getName(), saved.getId());
        return saved;
    }

    @Transactional
    public MenuItem addMenuItem(MenuItemRequest request) {
        logger.info("Admin adding menu item: {} for restaurant: {}", request.getName(), request.getRestaurantId());

        Restaurant restaurant = restaurantRepository.findById(request.getRestaurantId())
                .orElseThrow(() -> new com.foodorder.exception.RestaurantNotFoundException(request.getRestaurantId()));

        MenuItem item = MenuItem.builder()
                .restaurant(restaurant)
                .name(request.getName())
                .description(request.getDescription())
                .price(request.getPrice())
                .category(request.getCategory())
                .imageUrl(request.getImageUrl())
                .available(request.getAvailable() != null ? request.getAvailable() : true)
                .build();

        MenuItem saved = menuItemRepository.save(item);
        logger.info("Menu item added: {} (id={})", saved.getName(), saved.getId());
        return saved;
    }
}
