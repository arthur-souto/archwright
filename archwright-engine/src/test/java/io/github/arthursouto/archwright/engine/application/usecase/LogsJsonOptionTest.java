package io.github.arthursouto.archwright.engine.application.usecase;

import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.PreviewResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.application.port.in.ResolvedDependency;
import io.github.arthursouto.archwright.engine.application.port.in.Warning;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import io.github.arthursouto.archwright.engine.domain.validation.TestClock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** BR-036 e BR-037: a opção "Logs JSON + tracing" resolvida pela linha do Boot, com e sem entrada de requisições. */
class LogsJsonOptionTest {

    @TempDir
    Path workspace;

    private ArchwrightEngine engine() {
        return ArchwrightEngine.builder().offline(true).cacheDirectory(workspace.resolve("cache")).clock(TestClock.fixed()).build();
    }

    private PreviewResult.Preview preview(String boot, String java, String... dependencies) {
        ProjectRequest request = new ProjectRequest(
                "pedido-api", "com.acme", null, "", "HEXAGONAL_LAYERED", List.of(),
                boot, java, "NONE", List.of(dependencies), List.of(), false);

        return (PreviewResult.Preview) engine().previewProject().preview(request);
    }

    private static List<String> coordinates(PreviewResult.Preview preview) {
        return preview.dependencies().stream()
                .map(dependency -> dependency.groupId() + ":" + dependency.artifactId())
                .toList();
    }

    @Test
    @DisplayName("BR-036 Boot 2.7: Sleuth e logstash-logback-encoder 7.3, com o BOM do Spring Cloud 2021.0.x")
    void bootTwoSeven() {
        PreviewResult.Preview preview = preview("2.7.18", "8", "web", "logs-json");

        assertThat(coordinates(preview)).contains(
                "org.springframework.cloud:spring-cloud-starter-sleuth",
                "net.logstash.logback:logstash-logback-encoder");
        assertThat(coordinates(preview)).doesNotContain("io.micrometer:micrometer-tracing-bridge-otel");
        assertThat(preview.paths()).contains("src/main/resources/logback-spring.xml");
    }

    @Test
    @DisplayName("BR-036 Boot 3.3: actuator, ponte OpenTelemetry e logstash-logback-encoder")
    void bootThreeThree() {
        PreviewResult.Preview preview = preview("3.3.13", "21", "web", "logs-json");

        assertThat(coordinates(preview)).contains(
                "org.springframework.boot:spring-boot-starter-actuator",
                "io.micrometer:micrometer-tracing-bridge-otel",
                "net.logstash.logback:logstash-logback-encoder");
        assertThat(preview.paths()).contains("src/main/resources/logback-spring.xml");
    }

    @Test
    @DisplayName("BR-036 Boot 3.5: JSON nativo, sem encoder e sem logback-spring.xml")
    void bootThreeFive() {
        PreviewResult.Preview preview = preview("3.5.16", "21", "web", "logs-json");

        assertThat(coordinates(preview)).contains(
                "org.springframework.boot:spring-boot-starter-actuator",
                "io.micrometer:micrometer-tracing-bridge-otel");
        assertThat(coordinates(preview)).doesNotContain("net.logstash.logback:logstash-logback-encoder");
        assertThat(preview.paths()).doesNotContain("src/main/resources/logback-spring.xml");
    }

    @Test
    @DisplayName("BR-036 Boot 4.2: spring-boot-starter-opentelemetry e JSON nativo")
    void bootFourTwo() {
        PreviewResult.Preview preview = preview("4.2.1", "25", "web", "logs-json");

        assertThat(coordinates(preview)).contains("org.springframework.boot:spring-boot-starter-opentelemetry");
        assertThat(coordinates(preview)).doesNotContain(
                "net.logstash.logback:logstash-logback-encoder", "io.micrometer:micrometer-tracing-bridge-otel");
        assertThat(preview.paths()).doesNotContain("src/main/resources/logback-spring.xml");
    }

    @Test
    @DisplayName("BR-038 com actuator já escolhido, o starter do actuator entra uma vez só no pom")
    void doesNotDuplicateActuator() throws IOException {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            Path out = Files.createDirectory(workspace.resolve("out-" + boot));
            ProjectRequest request = new ProjectRequest(
                    "pedido-api", "com.acme", null, "", "HEXAGONAL_LAYERED", List.of(),
                    boot, boot.startsWith("2.7") ? "8" : "21", "NONE", List.of("actuator", "web", "logs-json"), List.of(), false);

            engine().generateProject().generate(request, new ExportTarget(ExportFormat.FOLDER, out, false));
            String pom = Files.readString(out.resolve("pedido-api/pom.xml"));

            assertThat(pom.split("<artifactId>spring-boot-starter-actuator</artifactId>", -1)).as(boot).hasSize(2);
        }
    }

    @Test
    @DisplayName("BR-037 só web: sem o aviso TRACING_WITHOUT_ENTRYPOINT e sem dependência incluída")
    void onlyWebDoesNotWarn() {
        PreviewResult.Preview preview = preview("3.5.16", "21", "web", "logs-json");

        assertThat(preview.warnings()).extracting(Warning::code)
                .doesNotContain("TRACING_WITHOUT_ENTRYPOINT", "DEPENDENCY_ADDED");
    }

    @Test
    @DisplayName("BR-037 sem web nem outra entrada: gera, não inclui web e avisa TRACING_WITHOUT_ENTRYPOINT")
    void noEntrypointWarnsAndDoesNotAddWeb() {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            PreviewResult.Preview preview = preview(boot, boot.startsWith("2.7") ? "8" : "21", "logs-json");

            assertThat(preview.warnings()).extracting(Warning::code).as(boot)
                    .contains("TRACING_WITHOUT_ENTRYPOINT").doesNotContain("DEPENDENCY_ADDED");
            assertThat(preview.dependencies()).extracting(ResolvedDependency::id).as(boot).containsOnly("logs-json");
            assertThat(coordinates(preview)).as(boot).noneMatch(coordinate -> coordinate.contains("starter-web"));
        }
    }

    @Test
    @DisplayName("BR-037 sem logs-json nunca avisa, mesmo sem web")
    void withoutTheOptionThereIsNoWarning() {
        assertThat(preview("3.5.16", "21").warnings()).extracting(Warning::code).doesNotContain("TRACING_WITHOUT_ENTRYPOINT");
    }

    private String applicationYaml(String boot, String java, String... dependencies) throws IOException {
        Path out = Files.createTempDirectory(workspace, "yaml");
        ProjectRequest request = new ProjectRequest(
                "pedido-api", "com.acme", null, "", "HEXAGONAL_LAYERED", List.of(),
                boot, java, "NONE", List.of(dependencies), List.of(), false);

        engine().generateProject().generate(request, new ExportTarget(ExportFormat.FOLDER, out, false));

        return Files.readString(out.resolve("pedido-api/src/main/resources/application.yaml"));
    }

    @Test
    @DisplayName("BR-036 2.7 e 3.0 a 3.3 desligam o banner (entre aspas); 3.4+ e 4.x deixam o Spring fazer isso sozinho")
    void turnsTheBannerOffOnlyWhereTheJsonComesFromLogback() throws IOException {
        for (String boot : List.of("2.7.18", "3.0.13", "3.3.13")) {
            assertThat(applicationYaml(boot, boot.startsWith("2.7") ? "8" : "21", "web", "logs-json"))
                    .as(boot).contains("  main:\n    banner-mode: \"off\"\n");
        }
        for (String boot : List.of("3.4.13", "3.5.16", "4.2.1")) {
            assertThat(applicationYaml(boot, "21", "web", "logs-json")).as(boot).doesNotContain("banner-mode");
        }
    }

    @Test
    @DisplayName("BR-036 sem logs-json nenhuma linha gera banner-mode")
    void withoutTheOptionTheBannerIsUntouched() throws IOException {
        assertThat(applicationYaml("3.3.13", "21", "web")).doesNotContain("banner-mode");
        assertThat(applicationYaml("2.7.18", "8", "web")).doesNotContain("banner-mode");
    }
}
