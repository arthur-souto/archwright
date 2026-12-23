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
    @DisplayName("BR-036 Boot 3.5: actuator, ponte OpenTelemetry e encoder 8.1 com logback-spring.xml")
    void bootThreeFive() {
        PreviewResult.Preview preview = preview("3.5.16", "21", "web", "logs-json");

        assertThat(coordinates(preview)).contains(
                "org.springframework.boot:spring-boot-starter-actuator",
                "io.micrometer:micrometer-tracing-bridge-otel",
                "net.logstash.logback:logstash-logback-encoder");
        assertThat(preview.paths()).contains("src/main/resources/logback-spring.xml");
    }

    @Test
    @DisplayName("BR-036 Boot 4.2: spring-boot-starter-opentelemetry e encoder 9.0 com logback-spring.xml")
    void bootFourTwo() {
        PreviewResult.Preview preview = preview("4.2.1", "25", "web", "logs-json");

        assertThat(coordinates(preview)).contains(
                "org.springframework.boot:spring-boot-starter-opentelemetry",
                "net.logstash.logback:logstash-logback-encoder");
        assertThat(coordinates(preview)).doesNotContain("io.micrometer:micrometer-tracing-bridge-otel");
        assertThat(preview.paths()).contains("src/main/resources/logback-spring.xml");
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

    private static final List<String> ALL_LINES = List.of(
            "2.7.18", "3.0.13", "3.1.12", "3.2.12", "3.3.13", "3.4.13", "3.5.16", "4.0.11", "4.1.4", "4.2.1");

    private static String javaFor(String boot) {
        return boot.startsWith("2.7") ? "8" : boot.startsWith("4.") ? "25" : "21";
    }

    @Test
    @DisplayName("BR-036 em todas as linhas: banner-mode \"off\" entre aspas e nenhum logging.structured")
    void turnsTheBannerOffAndNeverUsesNativeJson() throws IOException {
        for (String boot : ALL_LINES) {
            assertThat(applicationYaml(boot, javaFor(boot), "web", "logs-json"))
                    .as(boot).contains("  main:\n    banner-mode: \"off\"\n").doesNotContain("structured");
        }
    }

    @Test
    @DisplayName("BR-036 só o Boot 4.x desliga a exportação OTLP de métricas")
    void otlpMetricsOffOnlyOnBootFour() throws IOException {
        for (String boot : ALL_LINES) {
            String yaml = applicationYaml(boot, javaFor(boot), "web", "logs-json");

            if (boot.startsWith("4.")) {
                assertThat(yaml).as(boot).contains("otlp:").contains("enabled: false");
            } else {
                assertThat(yaml).as(boot).doesNotContain("otlp");
            }
        }
    }

    private Path generateProject(String boot, String style, String... dependencies) throws IOException {
        Path out = Files.createTempDirectory(workspace, "p");
        ProjectRequest request = new ProjectRequest(
                "pedido-api", "com.acme", null, "", style, style.equals("HEXAGONAL_MODULAR") ? List.of("pedidos") : List.of(),
                boot, javaFor(boot), "NONE", List.of(dependencies), List.of(), true);

        assertThat(engine().generateProject().generate(request, new ExportTarget(ExportFormat.FOLDER, out, false)))
                .as(boot).isInstanceOf(io.github.arthursouto.archwright.engine.application.port.in.GenerationResult.Success.class);

        return out.resolve("pedido-api");
    }

    @Test
    @DisplayName("BR-039 JsonLog e logback-spring.xml só existem com logs-json, em pacote fora do domínio de cada estilo")
    void jsonLogOnlyWithTheOption() throws IOException {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            for (boolean web : List.of(true, false)) {
                String[] with = web ? new String[] {"web", "logs-json"} : new String[] {"logs-json"};
                String[] without = web ? new String[] {"web"} : new String[0];
                String base = "src/main/java/com/acme/pedidoapi/";

                Path layered = generateProject(boot, "HEXAGONAL_LAYERED", with);
                assertThat(layered.resolve(base + "infrastructure/logging/JsonLog.java")).as(boot + web).isRegularFile();
                assertThat(layered.resolve(base + "infrastructure/logging/package-info.java")).as(boot + web).isRegularFile();
                assertThat(layered.resolve("src/main/resources/logback-spring.xml")).as(boot + web).isRegularFile();
                assertThat(Files.readString(layered.resolve(base + "infrastructure/logging/JsonLog.java")))
                        .startsWith("package com.acme.pedidoapi.infrastructure.logging;");

                Path modular = generateProject(boot, "HEXAGONAL_MODULAR", with);
                assertThat(modular.resolve(base + "shared/adapter/logging/JsonLog.java")).as(boot + web).isRegularFile();
                assertThat(modular.resolve(base + "shared/adapter/logging/package-info.java")).as(boot + web).isRegularFile();
                assertThat(Files.readString(modular.resolve(base + "shared/adapter/logging/JsonLog.java")))
                        .startsWith("package com.acme.pedidoapi.shared.adapter.logging;");

                for (String style : List.of("HEXAGONAL_LAYERED", "HEXAGONAL_MODULAR")) {
                    Path plain = generateProject(boot, style, without);
                    try (var files = Files.walk(plain)) {
                        assertThat(files.map(path -> path.getFileName().toString()).toList()).as(boot + style + web)
                                .doesNotContain("JsonLog.java", "logback-spring.xml");
                    }
                    assertThat(Files.readString(plain.resolve("README.md"))).as(boot + style).doesNotContain("JsonLog");
                }
            }
        }
    }

    @Test
    @DisplayName("BR-036 a versão do encoder e a classe de indentação estão certas em cada linha")
    void encoderVersionAndPrettyPrintingClassPerLine() throws IOException {
        java.util.Map<String, String> encoder = java.util.Map.of(
                "2.7.18", "7.3", "3.0.13", "7.4", "3.2.12", "7.4", "3.3.13", "8.1", "3.4.13", "8.1", "3.5.16", "8.1",
                "4.0.11", "9.0", "4.1.4", "9.0", "4.2.1", "9.0");

        for (var entry : encoder.entrySet()) {
            Path project = generateProject(entry.getKey(), "HEXAGONAL_LAYERED", "web", "logs-json");
            String pom = Files.readString(project.resolve("pom.xml"));
            String xml = Files.readString(project.resolve("src/main/resources/logback-spring.xml"));

            assertThat(pom).as(entry.getKey()).contains("<logstash-encoder.version>" + entry.getValue() + "</logstash-encoder.version>");
            assertThat(xml).as(entry.getKey()).contains("\"service\":\"${service}\"", "<marker>OBJETO</marker>",
                    "<springProperty name=\"service\" source=\"spring.application.name\"/>");
            if (entry.getValue().equals("9.0")) {
                assertThat(xml).as(entry.getKey())
                        .contains("<decorator class=\"net.logstash.logback.decorate.PrettyPrintingDecorator\"/>")
                        .doesNotContain("jsonGeneratorDecorator");
            } else {
                assertThat(xml).as(entry.getKey())
                        .contains("<jsonGeneratorDecorator class=\"net.logstash.logback.decorate.PrettyPrintingJsonGeneratorDecorator\"/>")
                        .doesNotContain("PrettyPrintingDecorator");
            }
        }
    }

    @Test
    @DisplayName("BR-039 JsonLog usa só Java 8: compila no Java mínimo de cada linha (sem var, record ou text block)")
    void jsonLogIsJavaEightSource() throws IOException {
        String source = Files.readString(generateProject("2.7.18", "HEXAGONAL_LAYERED", "logs-json")
                .resolve("src/main/java/com/acme/pedidoapi/infrastructure/logging/JsonLog.java"));

        assertThat(source).doesNotContain(" var ", "record ", "\"\"\"").contains("kv(name, value)", "MarkerFactory.getMarker(\"OBJETO\")");
    }

    @Test
    @DisplayName("BR-039 o README só fala de JsonLog, perfil dev e dados sensíveis com logs-json")
    void readmeDocumentsJsonLogOnlyWithTheOption() throws IOException {
        String readme = Files.readString(generateProject("3.5.16", "HEXAGONAL_LAYERED", "web", "logs-json").resolve("README.md"));

        assertThat(readme).contains("log.info(", "JsonLog.info(log, \"teste\", \"t\", t)", "IntelliJ", "Active profiles",
                "-Dspring-boot.run.profiles=dev", "SPRING_PROFILES_ACTIVE=dev", "Não use `dev` em produção",
                "senha, token, CPF nem dados de cartão");
    }

    @Test
    @DisplayName("BR-036 sem logs-json nenhuma linha gera banner-mode")
    void withoutTheOptionTheBannerIsUntouched() throws IOException {
        assertThat(applicationYaml("3.3.13", "21", "web")).doesNotContain("banner-mode");
        assertThat(applicationYaml("2.7.18", "8", "web")).doesNotContain("banner-mode");
    }
}
