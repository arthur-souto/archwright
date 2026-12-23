package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.PreviewProjectUseCase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import tools.jackson.databind.JsonNode;

import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(InternalErrorTest.Failing.class)
class InternalErrorTest {

    @LocalServerPort
    int port;

    @TestConfiguration
    static class Failing {

        @Bean
        @Primary
        PreviewProjectUseCase failingUseCase() {
            return command -> {
                throw new IllegalStateException("segredo-interno /etc/passwd jdbc:postgresql://host/db");
            };
        }
    }

    @Test
    @DisplayName("erro inesperado é 500 INTERNAL_ERROR e não vaza mensagem, classe nem stack trace")
    void unexpectedErrorDoesNotLeakDetails() {
        HttpResponse<String> response = new ApiClient(port).post("/api/projects/preview",
                "{\"artifactId\":\"pedido-api\",\"groupId\":\"com.acme\"}");
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
        assertThat(body.get("code").asString()).isEqualTo("INTERNAL_ERROR");
        assertThat(response.body()).doesNotContain("segredo", "passwd", "jdbc", "IllegalState", "Exception", "trace", "at io.");
    }
}
