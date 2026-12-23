package io.github.arthursouto.archwright.api.adapter.out.engine;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewedFile;
import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class EngineProjectGeneratorTest {

    @TempDir
    Path cache;

    private EngineProjectGenerator generator() {
        return new EngineProjectGenerator(
                ArchwrightEngine.builder().offline(true).cacheDirectory(cache.resolve("cache")).build().previewProject());
    }

    private static PreviewCommand command(String artifactId, String style, List<String> modules, String banner) {
        return new PreviewCommand(artifactId, "com.acme", "", "API de pedidos", style, modules, "4.2.1", "25", "NONE",
                List.of("web", "logs-json"), List.of(), true, banner);
    }

    @Test
    @DisplayName("traduz um pedido válido nos dois estilos")
    void translatesAValidRequest() {
        for (var entry : List.of(
                command("pedido-api", "HEXAGONAL_LAYERED", List.of("pedido"), "pedido-api"),
                command("pedido-api", "HEXAGONAL_MODULAR", List.of("pedidos", "pagamentos"), "pedido-api"))) {
            PreviewOutcome outcome = generator().preview(entry);

            assertThat(outcome).isInstanceOf(PreviewOutcome.Generated.class);
            var preview = ((PreviewOutcome.Generated) outcome).preview();
            assertThat(preview.files()).extracting(PreviewedFile::path).contains("pom.xml", "src/main/resources/banner.txt");
            assertThat(preview.dependencies()).extracting(dependency -> dependency.id()).contains("web", "logs-json");
            assertThat(preview.fitnessRules()).isNotEmpty();
            assertThat(preview.banner()).contains("pedido-api :: Spring Boot 4.2.1");
            assertThat(preview.bannerHiddenByJsonLogs()).isTrue();
            assertThat(preview.warnings()).extracting(warning -> warning.code()).contains("BANNER_HIDDEN_BY_JSON_LOGS");
        }
    }

    @Test
    @DisplayName("traduz várias violações juntas, com código, campo e parâmetros")
    void translatesSeveralViolations() {
        PreviewCommand invalid = new PreviewCommand("Pedido API", "", "", "", "ESTILO_X", List.of(), "4.2.1", "25", "NONE",
                List.of("web"), List.of(), true, "a".repeat(21));

        PreviewOutcome outcome = generator().preview(invalid);

        assertThat(outcome).isInstanceOf(PreviewOutcome.Rejected.class);
        List<ProjectViolation> violations = ((PreviewOutcome.Rejected) outcome).violations();
        assertThat(violations).extracting(ProjectViolation::field).contains("artifactId", "groupId", "bannerText");
        assertThat(violations).filteredOn(violation -> violation.code().equals("INVALID_BANNER_TEXT"))
                .singleElement().satisfies(violation -> assertThat(violation.params()).containsEntry("max", "20"));
    }
}
