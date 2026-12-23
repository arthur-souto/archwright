package io.github.arthursouto.archwright.api.adapter.in.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;

import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
class SwaggerDevTest {

    @LocalServerPort
    int port;

    @Test
    @DisplayName("perfil dev: Swagger UI e /v3/api-docs respondem 200")
    void swaggerIsOpenInDev() {
        ApiClient client = new ApiClient(port);

        assertThat(client.get("/v3/api-docs").statusCode()).isEqualTo(200);
        assertThat(client.get("/swagger-ui/index.html").statusCode()).isEqualTo(200);
    }

    @Test
    @DisplayName("o contrato documenta os dois endpoints, o pedido, os exemplos e os erros 400, 413 e 500")
    void contractDocumentsEveryEndpoint() {
        HttpResponse<String> response = new ApiClient(port).get("/v3/api-docs");
        JsonNode docs = ApiClient.json(response);
        JsonNode preview = docs.get("paths").get("/api/projects/preview").get("post");

        assertThat(docs.get("paths").has("/health")).isTrue();
        assertThat(docs.get("paths").get("/health").get("get").get("summary").asString()).isNotBlank();
        assertThat(preview.get("summary").asString()).isNotBlank();
        assertThat(preview.get("responses").has("200")).isTrue();
        assertThat(preview.get("responses").has("400")).isTrue();
        assertThat(preview.get("responses").has("413")).isTrue();
        assertThat(preview.get("responses").has("500")).isTrue();
        assertThat(preview.toString()).contains("VALIDATION_FAILED", "INVALID_JSON", "BODY_TOO_LARGE", "INTERNAL_ERROR");
        assertThat(docs.get("components").get("schemas").get("PreviewRequest").get("properties").has("bannerText")).isTrue();
        assertThat(docs.get("components").get("schemas").get("PreviewRequest").get("properties").get("artifactId").has("description")).isTrue();
    }

    @Test
    @DisplayName("o contrato documenta o generate com o ZIP binário e os erros 400, 413, 500 e 503")
    void contractDocumentsTheGenerateEndpoint() {
        JsonNode docs = ApiClient.json(new ApiClient(port).get("/v3/api-docs"));
        JsonNode generate = docs.get("paths").get("/api/projects/generate").get("post");
        JsonNode zip = generate.get("responses").get("200").get("content").get("application/zip").get("schema");

        assertThat(generate.get("summary").asString()).isNotBlank();
        assertThat(zip.get("type").asString()).isEqualTo("string");
        assertThat(zip.get("format").asString()).isEqualTo("binary");
        assertThat(generate.get("responses").has("400")).isTrue();
        assertThat(generate.get("responses").has("413")).isTrue();
        assertThat(generate.get("responses").has("500")).isTrue();
        assertThat(generate.get("responses").has("503")).isTrue();
        assertThat(generate.toString()).contains("VALIDATION_FAILED", "BODY_TOO_LARGE", "INTERNAL_ERROR", "BUSY");
    }
}
