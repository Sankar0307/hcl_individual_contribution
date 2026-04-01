package com.foodorder.service;

import com.foodorder.dto.LoginRequest;
import com.foodorder.dto.LoginResponse;
import com.foodorder.dto.RegisterRequest;
import com.foodorder.email.EmailService;
import com.foodorder.entity.Admin;
import com.foodorder.entity.User;
import com.foodorder.exception.EmailAlreadyExistsException;
import com.foodorder.exception.InvalidCredentialsException;
import com.foodorder.exception.PhoneAlreadyExistsException;
import com.foodorder.repository.AdminRepository;
import com.foodorder.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Transactional
    public LoginResponse registerUser(RegisterRequest request) {
        logger.info("Registering new user with email: {}", request.getEmail());

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(request.getEmail());
        }
        if (userRepository.existsByPhone(request.getPhone())) {
            throw new PhoneAlreadyExistsException(request.getPhone());
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .address(request.getAddress())
                .role("USER")
                .build();

        User saved = userRepository.save(user);
        logger.info("User registered successfully: {}", saved.getEmail());

        // Send registration success email (non-blocking on error)
        try {
            emailService.sendRegistrationEmail(saved);
        } catch (Exception e) {
            logger.warn("Registration email failed for {}: {}", saved.getEmail(), e.getMessage());
        }

        return LoginResponse.builder()
                .id(saved.getId())
                .name(saved.getName())
                .email(saved.getEmail())
                .role("USER")
                .message("Registration successful! Welcome to FoodOrder!")
                .build();
    }

    public LoginResponse loginUser(LoginRequest request, HttpServletRequest httpRequest) {
        logger.info("Login attempt for email: {} role: {}", request.getEmail(), request.getRole());

        if ("ADMIN".equalsIgnoreCase(request.getRole())) {
            return loginAdmin(request, httpRequest);
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            logger.warn("Invalid password for user: {}", request.getEmail());
            throw new InvalidCredentialsException();
        }

        HttpSession session = httpRequest.getSession(true);
        session.setAttribute("userId", user.getId());
        session.setAttribute("userEmail", user.getEmail());
        session.setAttribute("userRole", "USER");

        logger.info("User logged in successfully: {} | Session: {}", user.getEmail(), session.getId());

        return LoginResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role("USER")
                .message("Login successful!")
                .build();
    }

    private LoginResponse loginAdmin(LoginRequest request, HttpServletRequest httpRequest) {
        Admin admin = adminRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new com.foodorder.exception.AdminNotFoundException(request.getEmail()));

        if (!passwordEncoder.matches(request.getPassword(), admin.getPassword())) {
            logger.warn("Invalid password for admin: {}", request.getEmail());
            throw new com.foodorder.exception.InvalidAdminCredentialsException("Invalid admin password");
        }

        HttpSession session = httpRequest.getSession(true);
        session.setAttribute("userId", admin.getId());
        session.setAttribute("userEmail", admin.getEmail());
        session.setAttribute("userRole", "ADMIN");

        logger.info("Admin logged in: {} | Session: {}", admin.getEmail(), session.getId());

        return LoginResponse.builder()
                .id(admin.getId())
                .name(admin.getName())
                .email(admin.getEmail())
                .role("ADMIN")
                .message("Admin login successful!")
                .build();
    }

    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            String email = (String) session.getAttribute("userEmail");
            session.invalidate();
            logger.info("User logged out: {}", email);
        }
    }

    public static Long getSessionUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) return null;
        return (Long) session.getAttribute("userId");
    }

    public static String getSessionRole(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) return null;
        return (String) session.getAttribute("userRole");
    }
}
