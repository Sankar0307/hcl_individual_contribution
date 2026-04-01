package com.foodorder.service;

import com.foodorder.dto.RatingRequest;
import com.foodorder.entity.*;
import com.foodorder.exception.OrderNotFoundException;
import com.foodorder.exception.UserNotFoundException;
import com.foodorder.repository.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RatingService {

    private static final Logger logger = LoggerFactory.getLogger(RatingService.class);

    private final RatingRepository ratingRepository;
    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;

    @Transactional
    public Rating submitRating(Long userId, RatingRequest request) {
        logger.info("User {} submitting rating {} for restaurant {}", userId, request.getRating(), request.getRestaurantId());

        if (ratingRepository.existsByOrderId(request.getOrderId())) {
            throw new RuntimeException("Rating already submitted for this order");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        Restaurant restaurant = restaurantRepository.findById(request.getRestaurantId())
                .orElseThrow(() -> new RuntimeException("Restaurant not found"));

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new OrderNotFoundException(request.getOrderId()));

        if (order.getStatus() != Order.OrderStatus.DELIVERED) {
            throw new RuntimeException("Can only rate delivered orders");
        }

        Rating rating = Rating.builder()
                .user(user)
                .restaurant(restaurant)
                .order(order)
                .rating(request.getRating())
                .review(request.getReview())
                .build();

        Rating saved = ratingRepository.save(rating);

        // Update restaurant average rating
        Double avg = ratingRepository.calculateAverageRating(restaurant.getId());
        if (avg != null) {
            restaurant.setRating(Math.round(avg * 10.0) / 10.0);
            restaurantRepository.save(restaurant);
        }

        logger.info("Rating submitted successfully for restaurant {}", request.getRestaurantId());
        return saved;
    }

    public List<Rating> getRatingsByRestaurant(Long restaurantId) {
        return ratingRepository.findByRestaurantId(restaurantId);
    }
}
