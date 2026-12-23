package io.github.arthursouto.archwright.api.application.port.in;

public interface GenerateProjectArchiveUseCase {

    ArchiveOutcome generate(PreviewCommand command);
}
