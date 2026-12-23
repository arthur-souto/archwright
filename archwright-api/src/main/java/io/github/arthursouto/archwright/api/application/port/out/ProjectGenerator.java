package io.github.arthursouto.archwright.api.application.port.out;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;

public interface ProjectGenerator {

    PreviewOutcome preview(PreviewCommand command);
}
