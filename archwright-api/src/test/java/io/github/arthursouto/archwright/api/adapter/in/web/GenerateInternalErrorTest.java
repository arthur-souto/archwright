package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.adapter.out.engine.EngineProjectArchiver;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
import io.github.arthursouto.archwright.engine.application.port.in.GenerateProjectUseCase;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.Violation;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import tools.jackson.databind.JsonNode;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(GenerateInternalErrorTest.RefusingDestination.class)
class GenerateInternalErrorTest {

    static final Path WORK = createWork();

    @LocalServerPort
    int port;

    private static Path createWork() {
        try {
            return Files.createTempDirectory("archwright-leak-");
        } catch (java.io.IOException failure) {
            throw new IllegalStateException(failure);
        }
    }

    @TestConfiguration
    static class RefusingDestination {

        @Bean
        @Primary
        ProjectArchiver refusingArchiver() {
            GenerateProjectUseCase refusing = (request, target) -> new GenerationResult.Failure(List.of(
                    new Violation("DESTINATION_NOT_FOUND", "destination", Map.of("path", "/var/segredo/pasta-interna"))));

            return new EngineProjectArchiver(refusing, WORK);
        }
    }

    @Test
    @DisplayName("violação de destino é 500 INTERNAL_ERROR, sem caminhos nem códigos internos, e a pasta é apagada")
    void destinationViolationIsA500WithoutPaths() throws Exception {
        var response = new ApiClient(port).post("/api/projects/generate", "{\"artifactId\":\"pedido-api\",\"groupId\":\"com.acme\"}");
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
        assertThat(body.get("code").asString()).isEqualTo("INTERNAL_ERROR");
        assertThat(response.body()).doesNotContain("segredo", "/var", "pasta-interna", "DESTINATION", "archwright-leak", "Exception");
        try (Stream<Path> children = Files.list(WORK)) {
            assertThat(children.count()).isZero();
        }
    }
}
