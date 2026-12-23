package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;

import java.util.List;

final class ProjectRejectedException extends RuntimeException {

    private final transient List<ProjectViolation> violations;

    ProjectRejectedException(List<ProjectViolation> violations) {
        super(null, null, false, false);
        this.violations = List.copyOf(violations);
    }

    List<ProjectViolation> violations() {
        return violations;
    }
}
