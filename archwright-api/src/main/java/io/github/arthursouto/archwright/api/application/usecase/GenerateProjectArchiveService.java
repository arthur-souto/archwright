package io.github.arthursouto.archwright.api.application.usecase;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.GenerateProjectArchiveUseCase;
import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;

public final class GenerateProjectArchiveService implements GenerateProjectArchiveUseCase {

    private final ProjectArchiver archiver;

    public GenerateProjectArchiveService(ProjectArchiver archiver) {
        this.archiver = archiver;
    }

    @Override
    public ArchiveOutcome generate(PreviewCommand command) {
        return archiver.archive(command);
    }
}
