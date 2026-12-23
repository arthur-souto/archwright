package io.github.arthursouto.archwright.api.adapter.out.engine;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerateProjectUseCase;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.application.port.in.Violation;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import java.util.zip.ZipInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EngineProjectArchiverTest {

    @TempDir
    Path root;

    private Path work() throws IOException {
        return Files.createDirectory(root.resolve("work"));
    }

    private static PreviewCommand command(String artifactId) {
        return new PreviewCommand(artifactId, "com.acme", "", "API de pedidos", "HEXAGONAL_LAYERED", List.of("pedido"),
                "4.2.1", "25", "NONE", List.of("web"), List.of(), true, "");
    }

    private EngineProjectArchiver realArchiver(Path work) {
        return new EngineProjectArchiver(
                ArchwrightEngine.builder().offline(true).cacheDirectory(root.resolve("cache")).build().generateProject(), work);
    }

    private static long entries(Path directory) throws IOException {
        try (Stream<Path> children = Files.list(directory)) {
            return children.count();
        }
    }

    @Test
    @DisplayName("gera o ZIP com o motor real, devolve nome e bytes e apaga a pasta temporária")
    void archivesAndCleansUp() throws IOException {
        Path work = work();

        ArchiveOutcome outcome = realArchiver(work).archive(command("pedido-api"));

        assertThat(outcome).isInstanceOf(ArchiveOutcome.Archived.class);
        var archive = ((ArchiveOutcome.Archived) outcome).archive();
        assertThat(archive.fileName()).isEqualTo("pedido-api.zip");
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(archive.content()))) {
            assertThat(zip.getNextEntry().getName()).startsWith("pedido-api/");
        }
        assertThat(entries(work)).isZero();
    }

    @Test
    @DisplayName("violações do pedido viram Rejected e a pasta temporária é apagada")
    void rejectsAndCleansUp() throws IOException {
        Path work = work();

        ArchiveOutcome outcome = realArchiver(work).archive(command("Pedido API"));

        assertThat(outcome).isInstanceOf(ArchiveOutcome.Rejected.class);
        assertThat(((ArchiveOutcome.Rejected) outcome).violations()).extracting(violation -> violation.code())
                .contains("INVALID_ARTIFACT_ID");
        assertThat(entries(work)).isZero();
    }

    @Test
    @DisplayName("falha inesperada do motor propaga e a pasta temporária é apagada, mesmo com arquivo dentro")
    void cleansUpWhenTheEngineFails() throws IOException {
        Path work = work();
        GenerateProjectUseCase failing = (request, target) -> {
            try {
                Files.writeString(target.destination().resolve("sobra.zip"), "parcial");
            } catch (IOException failure) {
                throw new IllegalStateException(failure);
            }
            throw new IllegalStateException("falha do motor");
        };

        assertThatThrownBy(() -> new EngineProjectArchiver(failing, work).archive(command("pedido-api")))
                .isInstanceOf(IllegalStateException.class);

        assertThat(entries(work)).isZero();
    }

    @Test
    @DisplayName("violação de destino é falha do servidor, sem o caminho na mensagem, e a pasta é apagada")
    void destinationViolationIsAServerFailure() throws IOException {
        Path work = work();
        for (String code : List.of("DESTINATION_NOT_FOUND", "DESTINATION_NOT_WRITABLE", "TARGET_EXISTS", "TARGET_NOT_EMPTY")) {
            GenerateProjectUseCase refusing = (request, target) -> new GenerationResult.Failure(
                    List.of(new Violation(code, "destination", Map.of("path", target.destination().toString()))));

            assertThatThrownBy(() -> new EngineProjectArchiver(refusing, work).archive(command("pedido-api")))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining(code)
                    .satisfies(failure -> assertThat(failure.getMessage()).doesNotContain(work.toString(), "/"));
        }

        assertThat(entries(work)).isZero();
    }

    @Test
    @DisplayName("cada geração usa a própria pasta, dentro da pasta de trabalho")
    void eachGenerationUsesItsOwnDirectory() throws IOException {
        Path work = work();
        List<Path> seen = new ArrayList<>();
        GenerateProjectUseCase recording = (ProjectRequest request, ExportTarget target) -> {
            seen.add(target.destination());
            return new GenerationResult.Failure(List.of(new Violation("INVALID_ARTIFACT_ID", "artifactId", Map.of())));
        };
        EngineProjectArchiver archiver = new EngineProjectArchiver(recording, work);

        archiver.archive(command("pedido-api"));
        archiver.archive(command("pedido-api"));

        assertThat(seen).hasSize(2).doesNotHaveDuplicates().allSatisfy(path -> assertThat(path.getParent()).isEqualTo(work));
        assertThat(entries(work)).isZero();
    }
}
