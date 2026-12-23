package io.github.arthursouto.archwright.api.application.port.in;

import java.util.List;

public sealed interface PreviewOutcome {

    record Generated(ProjectPreview preview) implements PreviewOutcome {
    }

    record Rejected(List<ProjectViolation> violations) implements PreviewOutcome {

        public Rejected {
            violations = List.copyOf(violations);
        }
    }
}
