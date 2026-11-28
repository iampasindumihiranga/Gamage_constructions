package com.goodsrental.config;

import com.goodsrental.model.Category;
import com.goodsrental.model.Customer;
import com.goodsrental.model.Goods;
import com.goodsrental.model.SubCategory;
import com.goodsrental.model.User;
import com.goodsrental.repository.CategoryRepository;
import com.goodsrental.repository.CustomerRepository;
import com.goodsrental.repository.GoodsRepository;
import com.goodsrental.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Automatically seeds initial admin user, categories, equipment inventory, and customers
 * into MongoDB Atlas upon startup if collections are empty.
 */
@Component
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final GoodsRepository goodsRepository;
    private final CustomerRepository customerRepository;
    private final String defaultAdminUsername;
    private final String defaultAdminPassword;

    public DatabaseSeeder(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          CategoryRepository categoryRepository,
                          GoodsRepository goodsRepository,
                          CustomerRepository customerRepository,
                          @Value("${app.admin.username:}") String defaultAdminUsername,
                          @Value("${app.admin.password:}") String defaultAdminPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.goodsRepository = goodsRepository;
        this.customerRepository = customerRepository;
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
                seedGoods();
                seedCustomers();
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

    private void seedGoods() {
        if (goodsRepository.count() > 0) {
            return;
        }

        log.info("Seeding initial construction equipment goods into MongoDB Atlas...");
        List<Goods> items = new ArrayList<>();

        // 1. Concrete Mixer
        Goods mixer = new Goods();
        mixer.setItemCode("EQ-MIX-001");
        mixer.setItemName("1-Bag Concrete Mixer (Diesel Engine)");
        mixer.setCategory("Concrete & Masonry");
        mixer.setBrand("Tiger Mach");
        mixer.setModelNumber("TM-400D");
        mixer.setSerialNumber("CM-2024-001");
        mixer.setDescription("400L batch capacity, heavy duty tilting drum powered by 6HP diesel engine.");
        mixer.setImageUrl("https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=600&q=80");
        mixer.setTotalQuantity(8);
        mixer.setAvailableQuantity(5);
        mixer.setRentedQuantity(3);
        mixer.setUnderMaintenanceQuantity(0);
        mixer.setSubCategories(List.of(
                new SubCategory("sub-1-1", "400L Drum", 5, 8, 3)
        ));
        items.add(mixer);

        // 2. Concrete Poker Vibrator
        Goods vibrator = new Goods();
        vibrator.setItemCode("EQ-VIB-002");
        vibrator.setItemName("High Frequency Concrete Poker Vibrator");
        vibrator.setCategory("Concrete & Masonry");
        vibrator.setBrand("Mikasa");
        vibrator.setModelNumber("MGX-28");
        vibrator.setSerialNumber("PV-2024-012");
        vibrator.setDescription("Heavy-duty engine driven flexible needle vibrator for air-pocket elimination in RCC slabs.");
        vibrator.setImageUrl("https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80");
        vibrator.setTotalQuantity(12);
        vibrator.setAvailableQuantity(7);
        vibrator.setRentedQuantity(5);
        vibrator.setUnderMaintenanceQuantity(0);
        vibrator.setSubCategories(List.of(
                new SubCategory("sub-2-1", "38mm Needle", 4, 6, 2),
                new SubCategory("sub-2-2", "45mm Needle", 3, 6, 3)
        ));
        items.add(vibrator);

        // 3. Plate Compactor
        Goods compactor = new Goods();
        compactor.setItemCode("EQ-CMP-003");
        compactor.setItemName("Heavy Plate Compactor 100kg");
        compactor.setCategory("Earthmoving & Compaction");
        compactor.setBrand("Wacker Neuson");
        compactor.setModelNumber("WP-1550");
        compactor.setSerialNumber("PC-2024-004");
        compactor.setDescription("Robust soil and asphalt compactor with Honda GX160 engine and exciter system.");
        compactor.setImageUrl("https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?auto=format&fit=crop&w=600&q=80");
        compactor.setTotalQuantity(6);
        compactor.setAvailableQuantity(4);
        compactor.setRentedQuantity(1);
        compactor.setUnderMaintenanceQuantity(1);
        compactor.setSubCategories(List.of(
                new SubCategory("sub-3-1", "100kg Standard", 4, 6, 2)
        ));
        items.add(compactor);

        // 4. Demolition Jackhammer
        Goods jackhammer = new Goods();
        jackhammer.setItemCode("EQ-BRK-004");
        jackhammer.setItemName("Heavy Demolition Breaker / Jackhammer 30kg");
        jackhammer.setCategory("Demolition & Breaking Tools");
        jackhammer.setBrand("Bosch");
        jackhammer.setModelNumber("GSH 27 VC");
        jackhammer.setSerialNumber("JB-2024-009");
        jackhammer.setDescription("High impact 62 Joule electric breaker for reinforced concrete pavement demolition.");
        jackhammer.setImageUrl("https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80");
        jackhammer.setTotalQuantity(10);
        jackhammer.setAvailableQuantity(8);
        jackhammer.setRentedQuantity(2);
        jackhammer.setUnderMaintenanceQuantity(0);
        jackhammer.setSubCategories(List.of(
                new SubCategory("sub-4-1", "Pointed Chisel", 4, 5, 1),
                new SubCategory("sub-4-2", "Flat Chisel", 4, 5, 1)
        ));
        items.add(jackhammer);

        // 5. Silent Diesel Generator
        Goods generator = new Goods();
        generator.setItemCode("EQ-GEN-005");
        generator.setItemName("Silent Diesel Generator 10kVA");
        generator.setCategory("Power Generation & Lighting");
        generator.setBrand("Kipor");
        generator.setModelNumber("KDE12STA");
        generator.setSerialNumber("GN-2024-002");
        generator.setDescription("Canopied soundproof diesel generator unit, 230V single phase output with electric starter.");
        generator.setImageUrl("https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=600&q=80");
        generator.setTotalQuantity(4);
        generator.setAvailableQuantity(3);
        generator.setRentedQuantity(1);
        generator.setUnderMaintenanceQuantity(0);
        generator.setSubCategories(List.of(
                new SubCategory("sub-5-1", "10kVA Silent", 3, 4, 1)
        ));
        items.add(generator);

        // 6. Submersible Sludge / Trash Pump
        Goods pump = new Goods();
        pump.setItemCode("EQ-PMP-006");
        pump.setItemName("Submersible Dewatering Trash Pump 3-inch");
        pump.setCategory("Dewatering & Water Pumps");
        pump.setBrand("Tsurumi");
        pump.setModelNumber("KRS2-80");
        pump.setSerialNumber("WP-2024-019");
        pump.setDescription("Cast iron submersible mud and slurry pump for foundation dewatering, 50m delivery hose included.");
        pump.setImageUrl("https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&w=600&q=80");
        pump.setTotalQuantity(7);
        pump.setAvailableQuantity(6);
        pump.setRentedQuantity(1);
        pump.setUnderMaintenanceQuantity(0);
        pump.setSubCategories(List.of(
                new SubCategory("sub-6-1", "3-Inch High Flow", 6, 7, 1)
        ));
        items.add(pump);

        goodsRepository.saveAll(items);
        log.info("Seeded {} goods / equipment items into MongoDB Atlas.", items.size());
    }

    private void seedCustomers() {
        if (customerRepository.count() > 0) {
            return;
        }

        log.info("Seeding initial customers into MongoDB Atlas...");
        List<Customer> customers = new ArrayList<>();

        Customer c1 = new Customer();
        c1.setCustomerCode("CUST-1001");
        c1.setCustomerType("CONTRACTOR");
        c1.setFirstName("Sunil");
        c1.setLastName("Silva");
        c1.setBusinessName("Silva Engineering Ltd");
        c1.setNicOrBrn("PV-84920 / 781290345V");
        c1.setPhonePrimary("077 123 4567");
        c1.setPhoneSecondary("011 234 5678");
        c1.setEmail("silva.engineering@gmail.com");
        c1.setAddressLine1("No. 45, Baseline Road");
        c1.setAddressLine2("Dematagoda");
        c1.setCity("Colombo 09");
        c1.setDistrict("Colombo");
        c1.setPostalCode("00900");
        c1.setStatus("ACTIVE");
        c1.setNotes("Regular commercial contractor. High credit reliability.");
        customers.add(c1);

        Customer c2 = new Customer();
        c2.setCustomerCode("CUST-1002");
        c2.setCustomerType("CORPORATE");
        c2.setFirstName("Nimal");
        c2.setLastName("Perera");
        c2.setBusinessName("Perera Builders & Developers");
        c2.setNicOrBrn("PV-10293 / 820349281V");
        c2.setPhonePrimary("071 987 6543");
        c2.setPhoneSecondary("081 223 3445");
        c2.setEmail("pererabuilders.kandy@gmail.com");
        c2.setAddressLine1("No. 112, Peradeniya Road");
        c2.setCity("Kandy");
        c2.setDistrict("Kandy");
        c2.setPostalCode("20000");
        c2.setStatus("ACTIVE");
        c2.setNotes("Major residential builder in central province.");
        customers.add(c2);

        Customer c3 = new Customer();
        c3.setCustomerCode("CUST-1003");
        c3.setCustomerType("INDIVIDUAL");
        c3.setFirstName("K. M.");
        c3.setLastName("Jayasinghe");
        c3.setBusinessName("Jayasinghe Constructions");
        c3.setNicOrBrn("198523401293");
        c3.setPhonePrimary("076 555 4321");
        c3.setEmail("jayasinghe.const@yahoo.com");
        c3.setAddressLine1("Temple Road, Miriswatta");
        c3.setCity("Gampaha");
        c3.setDistrict("Gampaha");
        c3.setPostalCode("11000");
        c3.setStatus("ACTIVE");
        c3.setNotes("Masonry and road contractor.");
        customers.add(c3);

        Customer c4 = new Customer();
        c4.setCustomerCode("CUST-1004");
        c4.setCustomerType("INDIVIDUAL");
        c4.setFirstName("Kamal");
        c4.setLastName("Fernando");
        c4.setNicOrBrn("199023408129");
        c4.setPhonePrimary("075 444 8899");
        c4.setEmail("kamal.fernando@gmail.com");
        c4.setAddressLine1("No. 18, Station Road");
        c4.setCity("Negombo");
        c4.setDistrict("Gampaha");
        c4.setPostalCode("11500");
        c4.setStatus("ACTIVE");
        c4.setNotes("Individual home builder.");
        customers.add(c4);

        customerRepository.saveAll(customers);
        log.info("Seeded {} initial customers into MongoDB Atlas.", customers.size());
    }
}
