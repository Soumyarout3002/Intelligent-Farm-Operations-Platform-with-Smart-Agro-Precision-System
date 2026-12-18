
package com.backend.config;

import com.backend.entity.User;
import com.backend.repository.UserRepository;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            Environment environment) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {

        boolean adminExists = userRepository.findAll().stream()
                .anyMatch(user ->
                        "ADMIN".equalsIgnoreCase(user.getRole()));

        if (adminExists) {
            System.out.println(
                    "ADMIN account already exists. Bootstrap skipped.");
            return;
        }

        String name = environment.getProperty("ADMIN_BOOTSTRAP_NAME");
        String email = environment.getProperty("ADMIN_BOOTSTRAP_EMAIL");
        String password = environment.getProperty("ADMIN_BOOTSTRAP_PASSWORD");

        if (isBlank(name) || isBlank(email)
                || isBlank(password) || password.length() < 8) {

            throw new IllegalStateException(
                    "No ADMIN exists. Configure ADMIN_BOOTSTRAP_NAME, "
                    + "ADMIN_BOOTSTRAP_EMAIL and "
                    + "ADMIN_BOOTSTRAP_PASSWORD (minimum 8 characters)."
            );
        }

        String normalizedEmail = email.trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalStateException(
                    "The bootstrap email already belongs to another user."
            );
        }

        User admin = new User();

        admin.setName(name.trim());
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole("ADMIN");
        admin.setStatus("ACTIVE");
        admin.setLanguage("English");

        userRepository.save(admin);

        System.out.println(
                "Initial ADMIN account created successfully: "
                + normalizedEmail);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
