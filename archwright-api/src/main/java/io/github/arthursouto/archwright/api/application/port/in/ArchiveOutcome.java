package io.github.arthursouto.archwright.api.application.port.in;

import java.util.List;

public sealed interface ArchiveOutcome {

    record Archived(ProjectArchive archive) implements ArchiveOutcome {
    }

    record Rejected(List<ProjectViolation> violations) implements ArchiveOutcome {

        public Rejected {
            violations = List.copyOf(violations);
        }
    }
}
