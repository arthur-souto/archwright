package io.github.arthursouto.archwright.api.application.port.out;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;

public interface ProjectArchiver {

    ArchiveOutcome archive(PreviewCommand command);
}
