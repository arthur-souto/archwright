package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import org.apache.commons.compress.archivers.zip.ZipArchiveEntry;
import org.apache.commons.compress.archivers.zip.ZipFile;
import org.apache.commons.compress.utils.SeekableInMemoryByteChannel;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "archwright.api.max-concurrent-operations=64")
class GenerateEndpointTest {

    private static final String GENERATE = "/api/projects/generate";

    @LocalServerPort
    int port;

    @TempDir
    Path directory;

    private ApiClient client() {
        return new ApiClient(port);
    }

    private static String layered(String artifactId) {
        return """
                {"artifactId":"%s","groupId":"com.acme","architectureStyle":"HEXAGONAL_LAYERED","modules":["pedido"],
                "bootVersion":"4.2.1","javaVersion":"25","kit":"NONE","dependencies":["web","logs-json"],
                "extras":[],"fitnessFunctions":true,"bannerText":"%s"}""".formatted(artifactId, artifactId);
    }

    private static String modular(String artifactId, int modules) {
        String names = String.join(",", IntStream.range(0, modules).mapToObj(index -> "\"modulo" + index + "\"").toList());

        return """
                {"artifactId":"%s","groupId":"com.acme","architectureStyle":"HEXAGONAL_MODULAR","modules":[%s],
                "bootVersion":"4.2.1","javaVersion":"25","kit":"BASIC","dependencies":["web","validation","actuator"],
                "extras":["github-actions"]}""".formatted(artifactId, names);
    }

    private static List<String> entryNames(byte[] zip) throws IOException {
        List<String> names = new ArrayList<>();

        try (ZipInputStream input = new ZipInputStream(new ByteArrayInputStream(zip))) {
            for (ZipEntry entry = input.getNextEntry(); entry != null; entry = input.getNextEntry()) {
                input.readAllBytes();
                names.add(entry.getName());
            }
        }

        return names;
    }

    private static int unixMode(byte[] zip, String name) throws IOException {
        try (ZipFile file = ZipFile.builder().setByteArray(zip).get()) {
            ZipArchiveEntry entry = file.getEntry(name);

            return entry.getUnixMode() & 0777;
        }
    }

    private byte[] direct(ProjectRequest request, String artifactId) throws IOException {
        ArchwrightEngine engine = ArchwrightEngine.builder().offline(true).cacheDirectory(directory.resolve("cache")).build();
        Path output = Files.createTempDirectory(directory, "direct-");
        var result = engine.generateProject().generate(request, new ExportTarget(ExportFormat.ZIP, output, false));

        assertThat(result).isInstanceOf(GenerationResult.Success.class);

        return Files.readAllBytes(output.resolve(artifactId + ".zip"));
    }

    @Test
    @DisplayName("ZIP válido no estilo em camadas, com os cabeçalhos do contrato")
    void validLayeredZip() throws IOException {
        HttpResponse<byte[]> response = client().postForBytes(GENERATE, layered("pedido-api"));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Type")).hasValue("application/zip");
        assertThat(response.headers().firstValue("Content-Disposition")).hasValue("attachment; filename=\"pedido-api.zip\"");
        assertThat(response.headers().firstValue("Content-Length")).hasValue(String.valueOf(response.body().length));
        assertThat(response.headers().firstValue("Cache-Control")).hasValue("no-store");
        assertThat(entryNames(response.body())).contains("pedido-api/pom.xml", "pedido-api/mvnw", "pedido-api/src/main/resources/banner.txt");
        assertThat(unixMode(response.body(), "pedido-api/mvnw")).isEqualTo(0755);
        assertThat(unixMode(response.body(), "pedido-api/pom.xml")).isEqualTo(0644);
    }

    @Test
    @DisplayName("ZIP válido no estilo modular, com o mvnw executável")
    void validModularZip() throws IOException {
        HttpResponse<byte[]> response = client().postForBytes(GENERATE, modular("catalogo-api", 2));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Content-Disposition")).hasValue("attachment; filename=\"catalogo-api.zip\"");
        assertThat(entryNames(response.body())).contains("catalogo-api/pom.xml", "catalogo-api/mvnw");
        assertThat(unixMode(response.body(), "catalogo-api/mvnw")).isEqualTo(0755);
    }

    @Test
    @DisplayName("o ZIP da API é byte a byte igual ao gerado direto pelo motor com o mesmo pedido")
    void sameBytesAsTheEngine() throws IOException {
        ProjectRequest layered = new ProjectRequest("pedido-api", "com.acme", "", "", "HEXAGONAL_LAYERED", List.of("pedido"),
                "4.2.1", "25", "NONE", List.of("web", "logs-json"), List.of(), true, "pedido-api");
        ProjectRequest modular = new ProjectRequest("catalogo-api", "com.acme", "", "", "HEXAGONAL_MODULAR",
                List.of("modulo0", "modulo1"), "4.2.1", "25", "BASIC", List.of("web", "validation", "actuator"),
                List.of("github-actions"), true, "");

        assertThat(client().postForBytes(GENERATE, layered("pedido-api")).body()).isEqualTo(direct(layered, "pedido-api"));
        assertThat(client().postForBytes(GENERATE, modular("catalogo-api", 2)).body()).isEqualTo(direct(modular, "catalogo-api"));
    }

    @Test
    @DisplayName("várias violações juntas viram 400 VALIDATION_FAILED, sem ZIP")
    void severalViolationsTogether() {
        HttpResponse<String> response = client().post(GENERATE,
                "{\"artifactId\":\"Pedido API\",\"groupId\":\"\",\"architectureStyle\":\"X\",\"bannerText\":\"açaí\"}");
        JsonNode body = ApiClient.json(response);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
        assertThat(body.get("code").asString()).isEqualTo("VALIDATION_FAILED");
        assertThat(body.get("violations").size()).isGreaterThanOrEqualTo(3);
        assertThat(response.headers().firstValue("Content-Disposition")).isEmpty();
    }

    @Test
    @DisplayName("as violações do generate são as mesmas do preview")
    void sameViolationsAsThePreview() {
        String request = "{\"artifactId\":\"Pedido API\",\"groupId\":\"\"}";

        JsonNode generate = ApiClient.json(client().post(GENERATE, request));
        JsonNode preview = ApiClient.json(client().post("/api/projects/preview", request));

        assertThat(generate.get("violations")).isEqualTo(preview.get("violations"));
    }

    @Test
    @DisplayName("JSON inválido é 400 INVALID_JSON")
    void invalidJson() {
        HttpResponse<String> response = client().post(GENERATE, "{\"artifactId\":");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(ApiClient.json(response).get("code").asString()).isEqualTo("INVALID_JSON");
    }

    @Test
    @DisplayName("corpo acima de 32 KB é 413 BODY_TOO_LARGE")
    void bodyTooLarge() {
        String body = "{\"description\":\"" + "x".repeat(33_000) + "\"}";

        HttpResponse<String> response = client().post(GENERATE, body);

        assertThat(response.statusCode()).isEqualTo(413);
        assertThat(ApiClient.json(response).get("code").asString()).isEqualTo("BODY_TOO_LARGE");
    }

    @Test
    @DisplayName("20 gerações simultâneas de projetos diferentes: nenhum ZIP trocado ou corrompido")
    void twentyConcurrentGenerations() throws Exception {
        List<String> requests = new ArrayList<>();
        List<String> names = new ArrayList<>();

        for (int index = 0; index < 20; index++) {
            String name = "servico-" + index;
            names.add(name);
            requests.add(index % 2 == 0 ? layered(name) : modular(name, 1 + index % 5));
        }

        List<byte[]> expected = new ArrayList<>();
        for (String request : requests) {
            expected.add(client().postForBytes(GENERATE, request).body());
        }

        try (ExecutorService pool = Executors.newFixedThreadPool(20)) {
            List<Future<HttpResponse<byte[]>>> futures = new ArrayList<>();
            for (String request : requests) {
                Callable<HttpResponse<byte[]>> call = () -> client().postForBytes(GENERATE, request);
                futures.add(pool.submit(call));
            }

            for (int index = 0; index < futures.size(); index++) {
                HttpResponse<byte[]> response = futures.get(index).get();
                String name = names.get(index);

                assertThat(response.statusCode()).isEqualTo(200);
                assertThat(response.headers().firstValue("Content-Disposition")).hasValue("attachment; filename=\"" + name + ".zip\"");
                assertThat(response.body()).isEqualTo(expected.get(index));
                assertThat(entryNames(response.body())).isNotEmpty().allSatisfy(entry -> assertThat(entry).startsWith(name + "/"));
                assertThat(new String(response.body(), StandardCharsets.ISO_8859_1)).contains(name + "/pom.xml");
            }
        }

        assertThat(Collections.frequency(names, "servico-0")).isEqualTo(1);
    }
}
