package io.github.arthursouto.archwright.api.application.port.in;

public interface PreviewProjectUseCase {

    PreviewOutcome preview(PreviewCommand command);
}
