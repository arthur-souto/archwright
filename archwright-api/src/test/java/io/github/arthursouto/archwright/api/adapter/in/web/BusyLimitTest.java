package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.ProjectArchive;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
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
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"archwright.api.max-concurrent-operations=2", "archwright.api.retry-after-seconds=7"})
@Import(BusyLimitTest.Blocking.class)
class BusyLimitTest {

    private static final String BODY = "{\"artifactId\":\"pedido-api\",\"groupId\":\"com.acme\"}";
    private static final CountDownLatch ENTERED = new CountDownLatch(2);
    private static final CountDownLatch RELEASE = new CountDownLatch(1);

    @LocalServerPort
    int port;

    @TestConfiguration
    static class Blocking {

        @Bean
        @Primary
        ProjectArchiver blockingArchiver() {
            return command -> {
                ENTERED.countDown();
                await(RELEASE);

                return new ArchiveOutcome.Archived(new ProjectArchive("pedido-api.zip", new byte[] {1, 2, 3}));
            };
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            assertThat(latch.await(30, TimeUnit.SECONDS)).isTrue();
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(interrupted);
        }
    }

    @Test
    @DisplayName("no limite, preview e geração respondem 503 BUSY com Retry-After, o /health segue livre e, ao terminar, volta a 200")
    void limitReachedThenRecovers() throws Exception {
        ApiClient client = new ApiClient(port);

        List<CompletableFuture<HttpResponse<byte[]>>> running = List.of(
                CompletableFuture.supplyAsync(() -> client.postForBytes("/api/projects/generate", BODY)),
                CompletableFuture.supplyAsync(() -> client.postForBytes("/api/projects/generate", BODY)));
        await(ENTERED);

        HttpResponse<String> blockedPreview = client.post("/api/projects/preview", BODY);
        HttpResponse<String> blockedGenerate = client.post("/api/projects/generate", BODY);
        HttpResponse<String> health = client.get("/health");

        for (HttpResponse<String> blocked : List.of(blockedPreview, blockedGenerate)) {
            JsonNode problem = ApiClient.json(blocked);

            assertThat(blocked.statusCode()).isEqualTo(503);
            assertThat(blocked.headers().firstValue("Retry-After")).hasValue("7");
            assertThat(blocked.headers().firstValue("Content-Type")).hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
            assertThat(problem.get("code").asString()).isEqualTo("BUSY");
            assertThat(problem.get("status").asInt()).isEqualTo(503);
        }
        assertThat(health.statusCode()).isEqualTo(200);

        RELEASE.countDown();
        for (CompletableFuture<HttpResponse<byte[]>> done : running) {
            assertThat(done.get(30, TimeUnit.SECONDS).statusCode()).isEqualTo(200);
        }

        assertThat(client.post("/api/projects/preview", BODY).statusCode()).isNotEqualTo(503);
        assertThat(client.postForBytes("/api/projects/generate", BODY).statusCode()).isEqualTo(200);
    }
}
