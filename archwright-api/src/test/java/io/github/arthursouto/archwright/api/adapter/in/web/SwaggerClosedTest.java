package io.github.arthursouto.archwright.api.adapter.in.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

class SwaggerClosedTest {

    private static void assertClosed(int port) {
        ApiClient client = new ApiClient(port);

        assertThat(client.get("/v3/api-docs").statusCode()).isEqualTo(404);
        assertThat(client.get("/swagger-ui/index.html").statusCode()).isEqualTo(404);
        assertThat(client.get("/swagger-ui.html").statusCode()).isEqualTo(404);
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
    @ActiveProfiles("prod")
    class InProd {

        @LocalServerPort
        int port;

        @Test
        @DisplayName("perfil prod: Swagger UI e /v3/api-docs respondem 404")
        void closedInProd() {
            assertClosed(port);
        }
    }

    @Nested
    @SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
    class WithoutProfile {

        @LocalServerPort
        int port;

        @Test
        @DisplayName("sem perfil: Swagger UI e /v3/api-docs respondem 404")
        void closedWithoutProfile() {
            assertClosed(port);
        }
    }
}
