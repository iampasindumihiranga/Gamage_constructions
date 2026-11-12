package com.goodsrental;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/goods_rental_management?useSSL=false&allowPublicKeyRetrieval=true",
    "spring.datasource.username=mock_test_user",
    "spring.datasource.password=mock_test_pass",
    "spring.datasource.hikari.initialization-fail-timeout=-1"
})
class GoodsRentalApplicationTests {

    @Test
    void contextLoads() {
        // Verifies Spring application context configuration
    }
}
