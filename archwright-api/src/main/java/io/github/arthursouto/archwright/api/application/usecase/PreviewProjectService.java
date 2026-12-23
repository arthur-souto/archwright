package io.github.arthursouto.archwright.api.application.usecase;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewProjectUseCase;
import io.github.arthursouto.archwright.api.application.port.out.ProjectGenerator;

public final class PreviewProjectService implements PreviewProjectUseCase {

    private final ProjectGenerator generator;

    public PreviewProjectService(ProjectGenerator generator) {
        this.generator = generator;
    }

    @Override
    public PreviewOutcome preview(PreviewCommand command) {
        return generator.preview(command);
    }
}
