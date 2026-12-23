package io.github.arthursouto.archwright.engine.application.usecase;

import io.github.arthursouto.archwright.engine.application.port.in.BootVersionOption;
import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.application.port.in.Warning;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import io.github.arthursouto.archwright.engine.domain.validation.TestClock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** BR-024 com o catálogo oficial e o engine completo: a data vem do relógio injetado. */
class LegacyBootLineClockTest {

    @TempDir
    Path workspace;

    @Test
    @DisplayName("BR-024 Boot 4.0 em 2026-12-31 (último dia de suporte) gera sem aviso")
    void bootFourZeroOnTheLastDayHasNoWarning() throws IOException {
        assertThat(warningCodes("4.0.11", LocalDate.of(2026, 12, 31))).doesNotContain("LEGACY_BOOT_LINE");
        assertThat(legacyFlag("4.0.11", LocalDate.of(2026, 12, 31))).isFalse();
    }

    @Test
    @DisplayName("BR-024 Boot 4.0 em 2027-01-01 gera com o aviso LEGACY_BOOT_LINE")
    void bootFourZeroTheDayAfterWarns() throws IOException {
        assertThat(warningCodes("4.0.11", LocalDate.of(2027, 1, 1))).contains("LEGACY_BOOT_LINE");
        assertThat(legacyFlag("4.0.11", LocalDate.of(2027, 1, 1))).isTrue();
    }

    @Test
    @DisplayName("BR-024 em 2026-12-23: 3.5 e 2.7 avisam, 4.1 e 4.2 não")
    void warnsOnlyForLinesWithoutFreeSupportOnTheFixedDay() throws IOException {
        LocalDate today = TestClock.TODAY;

        assertThat(warningCodes("3.5.16", today)).contains("LEGACY_BOOT_LINE");
        assertThat(warningCodes("2.7.18", today)).contains("LEGACY_BOOT_LINE");
        assertThat(warningCodes("4.1.4", today)).doesNotContain("LEGACY_BOOT_LINE");
        assertThat(warningCodes("4.2.1", today)).doesNotContain("LEGACY_BOOT_LINE");
    }

    private List<String> warningCodes(String boot, LocalDate day) throws IOException {
        ArchwrightEngine engine = engine(day);
        Path destination = Files.createTempDirectory(workspace, "out");
        GenerationResult result = engine.generateProject()
                .generate(request(boot), new ExportTarget(ExportFormat.FOLDER, destination, false));

        assertThat(result).isInstanceOf(GenerationResult.Success.class);

        return ((GenerationResult.Success) result).warnings().stream().map(Warning::code).toList();
    }

    private boolean legacyFlag(String boot, LocalDate day) throws IOException {
        return engine(day).catalog().bootVersions().versions().stream()
                .filter(option -> option.version().equals(boot))
                .map(BootVersionOption::legacy)
                .findFirst()
                .orElseThrow();
    }

    private ArchwrightEngine engine(LocalDate day) throws IOException {
        return ArchwrightEngine.builder().offline(true)
                .cacheDirectory(Files.createTempDirectory(workspace, "cache"))
                .clock(TestClock.at(day))
                .build();
    }

    private static ProjectRequest request(String boot) {
        String java = boot.startsWith("2.7") ? "8" : boot.startsWith("3.") ? "21" : "25";

        return new ProjectRequest(
                "pedido-api", "com.acme", null, "", "HEXAGONAL_LAYERED", List.of(),
                boot, java, "NONE", List.of(), List.of(), true);
    }
}
