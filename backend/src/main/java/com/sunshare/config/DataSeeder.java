package com.sunshare.config;

import com.sunshare.entity.EmissionFactor;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.repository.EmissionFactorRepository;
import com.sunshare.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Idempotently seeds an initial COORDINATOR account and baseline EmissionFactor when APP_SEED_ENABLED=true.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final EmissionFactorRepository emissionFactorRepository;
    private final PasswordEncoder passwordEncoder;
    private final String coordinatorEmail;
    private final String coordinatorPassword;

    public DataSeeder(
            UserRepository userRepository,
            EmissionFactorRepository emissionFactorRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.coordinator-email}") String coordinatorEmail,
            @Value("${app.seed.coordinator-password}") String coordinatorPassword) {
        this.userRepository = userRepository;
        this.emissionFactorRepository = emissionFactorRepository;
        this.passwordEncoder = passwordEncoder;
        this.coordinatorEmail = coordinatorEmail;
        this.coordinatorPassword = coordinatorPassword;
    }

    @Override
    public void run(String... args) {
        User seededCoordinator = null;
        if (coordinatorPassword != null && !coordinatorPassword.isBlank()
                && !userRepository.existsByEmailIgnoreCase(coordinatorEmail)) {
            User coordinator = new User();
            coordinator.setFullName("Cooperative Coordinator");
            coordinator.setEmail(coordinatorEmail.trim().toLowerCase());
            coordinator.setPasswordHash(passwordEncoder.encode(coordinatorPassword));
            coordinator.setRole(Role.COORDINATOR);
            coordinator.setLocality("Central Cooperative Office");
            seededCoordinator = userRepository.save(coordinator);
            log.info("Seeded default coordinator account: {}", coordinator.getEmail());
        }

        if (emissionFactorRepository.count() == 0) {
            EmissionFactor factor = new EmissionFactor();
            factor.setKgCo2PerKwh(new BigDecimal("0.7160"));
            factor.setSourceName("Central Electricity Authority (CEA) CO2 Baseline Database");
            factor.setRegion("India National Grid");
            factor.setEffectiveFrom(LocalDate.of(2025, 1, 1));
            factor.setActive(true);
            factor.setCreatedBy(seededCoordinator);
            emissionFactorRepository.save(factor);
            log.info("Seeded baseline emission factor: 0.7160 kg CO2/kWh");
        }
    }
}
