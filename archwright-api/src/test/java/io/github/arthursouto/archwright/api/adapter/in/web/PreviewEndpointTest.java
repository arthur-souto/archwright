package io.github.arthursouto.archwright.api.adapter.in.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;

import java.io.ByteArrayInputStream;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "archwright.api.max-concurrent-operations=64")
class PreviewEndpointTest {

    private static final String PREVIEW = "/api/projects/preview";

    @LocalServerPort
    int port;

    private ApiClient client() {
        return new ApiClient(port);
    }

    private static String layered(String artifactId, String banner) {
        return """
                {"artifactId":"%s","groupId":"com.acme","architectureStyle":"HEXAGONAL_LAYERED","modules":["pedido"],
                "bootVersion":"4.2.1","javaVersion":"25","kit":"NONE","dependencies":["web","logs-json"],
                "extras":[],"fitnessFunctions":true,"bannerText":"%s"}""".formatted(artifactId, banner);
    }

    private static String modular(String artifactId, int modules) {
        String names = String.join(",", IntStream.range(0, modules).mapToObj(index -> "\"modulo" + index + "\"").toList());

        return """
                {"artifactId":"%s","groupId":"com.acme","architectureStyle":"HEXAGONAL_MODULAR","modules":[%s],
                "bootVersion":"4.2.1","javaVersion":"25","kit":"BASIC","dependencies":["web","validation","actuator"],
                "extras":["github-actions"]}""".formatted(artifactId, names);
    }

    @Test
    @DisplayName("GET /health responde UP sem chamar o motor")
    void healthIsUp() {
        HttpResponse<String> response = client().get("/health");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(ApiClient.json(response).get("status").asString()).isEqualTo("UP");
    }

    @Test
    @DisplayName("preview válido no estilo em camadas: arquivos, dependências, regras, avisos e banner; sem paths")
    void validLayeredPreview() {
        HttpResponse<String> response = client().post(PREVIEW, layered("pedido-api", "pedido-api"));
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/json"));
        assertThat(body.has("paths")).isFalse();
        assertThat(body.get("files").get(0).has("path")).isTrue();
        assertThat(body.get("files").get(0).has("lines")).isTrue();
        assertThat(body.get("dependencies").size()).isPositive();
        assertThat(body.get("fitnessRules").size()).isPositive();
        assertThat(body.get("banner").asString()).contains("pedido-api :: Spring Boot 4.2.1");
        assertThat(body.get("bannerHiddenByJsonLogs").asBoolean()).isTrue();
        assertThat(body.get("warnings").toString()).contains("BANNER_HIDDEN_BY_JSON_LOGS");
    }

    @Test
    @DisplayName("preview válido no estilo modular, com listas ausentes tratadas como vazias")
    void validModularPreview() {
        HttpResponse<String> response = client().post(PREVIEW, modular("pedido-api", 2));
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(body.get("files").toString()).contains("modulo0", "modulo1");
        assertThat(body.get("banner").asString()).isEmpty();
        assertThat(body.get("bannerHiddenByJsonLogs").asBoolean()).isFalse();
    }

    @Test
    @DisplayName("campos ausentes: listas viram vazias e as fitness functions ficam ligadas")
    void missingFieldsUseDefaults() {
        HttpResponse<String> response = client().post(PREVIEW, """
                {"artifactId":"pedido-api","groupId":"com.acme","architectureStyle":"HEXAGONAL_LAYERED",
                "bootVersion":"4.2.1","javaVersion":"25","kit":"NONE"}""");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(ApiClient.json(response).get("fitnessRules").size()).isPositive();
    }

    @Test
    @DisplayName("várias violações juntas viram um 400 problem+json VALIDATION_FAILED com a lista violations")
    void severalViolationsTogether() {
        HttpResponse<String> response = client().post(PREVIEW, """
                {"artifactId":"Pedido API","groupId":"","architectureStyle":"ESTILO_X","bootVersion":"9.9.9",
                "javaVersion":"25","kit":"NONE","bannerText":"açaí"}""");
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
        assertThat(body.get("code").asString()).isEqualTo("VALIDATION_FAILED");
        assertThat(body.get("status").asInt()).isEqualTo(400);
        JsonNode violations = body.get("violations");
        assertThat(violations.size()).isGreaterThanOrEqualTo(4);
        List<String> fields = new ArrayList<>();
        violations.forEach(violation -> {
            assertThat(violation.has("code")).isTrue();
            assertThat(violation.has("params")).isTrue();
            fields.add(violation.get("field").asString());
        });
        assertThat(fields).contains("artifactId", "groupId", "architectureStyle", "bannerText");
    }

    @Test
    @DisplayName("JSON inválido é 400 INVALID_JSON, sem lista de violações")
    void invalidJson() {
        for (String broken : List.of("{ not json", "", "[1,2]", "{\"artifactId\": }")) {
            HttpResponse<String> response = client().post(PREVIEW, broken);
            JsonNode body = ApiClient.json(response);

            assertThat(response.statusCode()).as(broken).isEqualTo(400);
            assertThat(body.get("code").asString()).as(broken).isEqualTo("INVALID_JSON");
            assertThat(body.has("violations")).isFalse();
            assertThat(response.body()).doesNotContain("Exception", "jackson", "tools.jackson");
        }
    }

    @Test
    @DisplayName("corpo maior que 32 KB é 413 BODY_TOO_LARGE, com Content-Length e em streaming")
    void bodyTooLarge() {
        String padding = "x".repeat(40_000);
        String body = "{\"description\":\"" + padding + "\"}";

        HttpResponse<String> sized = client().post(PREVIEW, body);
        HttpResponse<String> streamed = client().postStreaming(PREVIEW, new ByteArrayInputStream(body.getBytes()));

        for (HttpResponse<String> response : List.of(sized, streamed)) {
            assertThat(response.statusCode()).isEqualTo(413);
            assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
            assertThat(ApiClient.json(response).get("code").asString()).isEqualTo("BODY_TOO_LARGE");
        }
    }

    @Test
    @DisplayName("corpo exatamente no limite de 32 KB ainda é aceito")
    void bodyAtTheLimitIsAccepted() {
        String prefix = "{\"artifactId\":\"pedido-api\",\"groupId\":\"com.acme\",\"description\":\"";
        String suffix = "\"}";
        int padding = 32_768 - prefix.length() - suffix.length();

        HttpResponse<String> response = client().post(PREVIEW, prefix + "x".repeat(padding) + suffix);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(ApiClient.json(response).get("code").asString()).isEqualTo("VALIDATION_FAILED");
    }

    @Test
    @DisplayName("rota inexistente e método errado também são problem+json com code")
    void otherHttpErrorsAreProblems() {
        HttpResponse<String> missing = client().get("/api/nao-existe");
        HttpResponse<String> wrongMethod = client().get(PREVIEW);

        assertThat(missing.statusCode()).isEqualTo(404);
        assertThat(ApiClient.json(missing).get("code").asString()).isEqualTo("NOT_FOUND");
        assertThat(wrongMethod.statusCode()).isEqualTo(405);
        assertThat(ApiClient.json(wrongMethod).get("code").asString()).isEqualTo("METHOD_NOT_ALLOWED");
    }

    @Test
    @DisplayName("20 previews simultâneos devolvem o mesmo resultado que cada um teria sozinho")
    void twentyConcurrentPreviewsKeepTheirOwnResult() throws Exception {
        List<String> bodies = IntStream.range(0, 20)
                .mapToObj(index -> index % 2 == 0 ? layered("app-" + index, "banner" + index) : modular("app-" + index, 1 + index % 5))
                .toList();
        List<String> alone = bodies.stream().map(body -> client().post(PREVIEW, body).body()).toList();

        try (ExecutorService pool = Executors.newFixedThreadPool(20)) {
            List<Callable<HttpResponse<String>>> calls = bodies.stream()
                    .map(body -> (Callable<HttpResponse<String>>) () -> client().post(PREVIEW, body))
                    .toList();
            List<Future<HttpResponse<String>>> futures = pool.invokeAll(calls);

            for (int index = 0; index < futures.size(); index++) {
                HttpResponse<String> response = futures.get(index).get();

                assertThat(response.statusCode()).as("pedido " + index).isEqualTo(200);
                assertThat(response.body()).as("pedido " + index).isEqualTo(alone.get(index));
            }
        }

        assertThat(alone).doesNotHaveDuplicates();
    }
}
