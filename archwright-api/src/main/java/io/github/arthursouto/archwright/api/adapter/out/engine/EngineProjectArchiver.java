package io.github.arthursouto.archwright.api.adapter.out.engine;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.ProjectArchive;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerateProjectUseCase;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.Violation;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public final class EngineProjectArchiver implements ProjectArchiver {

    private static final List<String> SERVER_SIDE_PREFIXES = List.of("DESTINATION_", "TARGET_");

    private final GenerateProjectUseCase engine;
    private final Path workRoot;

    public EngineProjectArchiver(GenerateProjectUseCase engine, Path workRoot) {
        this.engine = engine;
        this.workRoot = workRoot;
    }

    @Override
    public ArchiveOutcome archive(PreviewCommand command) {
        try (TemporaryDirectory directory = TemporaryDirectory.createIn(workRoot)) {
            ExportTarget target = new ExportTarget(ExportFormat.ZIP, directory.path(), false);

            return switch (engine.generate(EngineRequests.of(command), target)) {
                case GenerationResult.Success success -> archived(success.output());
                case GenerationResult.Failure failure -> rejected(failure.violations());
            };
        } catch (IOException failure) {
            throw new UncheckedIOException("Falha ao gerar o ZIP do projeto", failure);
        }
    }

    private static ArchiveOutcome archived(Path zip) throws IOException {
        return new ArchiveOutcome.Archived(new ProjectArchive(zip.getFileName().toString(), Files.readAllBytes(zip)));
    }

    private static ArchiveOutcome rejected(List<Violation> violations) {
        violations.stream()
                .filter(EngineProjectArchiver::isServerSide)
                .findFirst()
                .ifPresent(violation -> {
                    throw new IllegalStateException("O motor recusou o destino do ZIP: " + violation.code());
                });

        return new ArchiveOutcome.Rejected(EngineRequests.violations(violations));
    }

    private static boolean isServerSide(Violation violation) {
        return SERVER_SIDE_PREFIXES.stream().anyMatch(violation.code()::startsWith);
    }
}
