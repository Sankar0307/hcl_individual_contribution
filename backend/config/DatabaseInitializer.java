package com.foodorder.config;

import com.foodorder.entity.Admin;
import com.foodorder.repository.AdminRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DatabaseInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DatabaseInitializer.class);

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        if (adminRepository.count() == 0) {
            logger.info("Initializing empty admin table with default admin...");
            Admin admin = Admin.builder()
                    .name("Super Admin")
                    .email("admin@foodorder.com")
                    .password(passwordEncoder.encode("admin123"))
                    .build();
            adminRepository.save(admin);
            logger.info("Default Admin created -> Email: admin@foodorder.com | Password: admin123");
        } else {
            logger.info("Admin table already initialized.");
        }
    }
}
