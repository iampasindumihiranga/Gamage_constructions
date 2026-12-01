package com.goodsrental.config;

import com.goodsrental.model.Category;
import com.goodsrental.model.User;
import com.goodsrental.repository.CategoryRepository;
import com.goodsrental.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Automatically seeds initial admin user and equipment categories
 * into MongoDB Atlas upon startup if collections are empty.
 */
@Component
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final String defaultAdminUsername;
    private final String defaultAdminPassword;

    public DatabaseSeeder(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          CategoryRepository categoryRepository,
                          @Value("${app.admin.username:}") String defaultAdminUsername,
                          @Value("${app.admin.password:}") String defaultAdminPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.defaultAdminUsername = defaultAdminUsername;
        this.defaultAdminPassword = defaultAdminPassword;
    }

    @Override
    public void run(String... args) {
        Thread seederThread = new Thread(() -> {
            try {
                // Wait briefly for application context and web server to bind
                Thread.sleep(2000);
                seedAdminUser();
                seedCategories();
                log.info("MongoDB Atlas database initialization check completed successfully.");
            } catch (Exception ex) {
                log.warn("Database initialization deferred (MongoDB Atlas not yet reachable): {}", ex.getMessage());
            }
        }, "db-seeder-thread");
        seederThread.setDaemon(true);
        seederThread.start();
    }

    private void seedAdminUser() {
        if (userRepository.count() > 0) {
            return;
        }
        String username = defaultAdminUsername != null ? defaultAdminUsername.trim() : "";
        String password = defaultAdminPassword != null ? defaultAdminPassword.trim() : "";
        if (username.isEmpty() || password.isEmpty()) {
            log.info("Skipping initial admin user seed: ADMIN_USERNAME / ADMIN_PASSWORD not configured.");
            return;
        }
        userRepository.save(new User(username, passwordEncoder.encode(password), "ADMIN"));
        log.info("Seeded default admin user '{}' into MongoDB Atlas.", username);
    }

    private void seedCategories() {
        if (categoryRepository.count() > 0) {
            return;
        }

        log.info("Seeding initial equipment categories into MongoDB Atlas...");
        List<Category> categories = List.of(
                new Category("CAT-CONC", "Concrete & Masonry", "Concrete mixers, poker vibrators, screeds, power trowels and masonry tools"),
                new Category("CAT-EARTH", "Earthmoving & Compaction", "Plate compactors, tamping rammers, roller compactors and trenchers"),
                new Category("CAT-DEMO", "Demolition & Breaking Tools", "Heavy duty jackhammers, demolition breakers and rotary SDS drills"),
                new Category("CAT-CUT", "Cutting & Bending Machinery", "Rebar benders, rebar cutters, concrete road cutters and table brick saws"),
                new Category("CAT-ACCESS", "Access & Scaffolding", "Aluminium mobile scaffold towers, palanchi scaffolding sets and extension ladders"),
                new Category("CAT-POW", "Power Generation & Lighting", "Silent diesel generators, portable petrol generator units and floodlight masts"),
                new Category("CAT-PUMP", "Dewatering & Water Pumps", "Submersible mud pumps, trash pumps and petrol/diesel suction water pumps"),
                new Category("CAT-COMP", "Air Compressors & Pneumatics", "Portable diesel screw compressors and pneumatic breaker attachments")
        );
        categoryRepository.saveAll(categories);
        log.info("Seeded {} categories into MongoDB Atlas.", categories.size());
    }
}
