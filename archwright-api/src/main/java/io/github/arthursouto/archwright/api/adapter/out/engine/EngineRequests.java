package io.github.arthursouto.archwright.api.adapter.out.engine;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.application.port.in.Violation;

import java.util.List;

final class EngineRequests {

    private EngineRequests() {
    }

    static ProjectRequest of(PreviewCommand command) {
        return new ProjectRequest(
                command.artifactId(),
                command.groupId(),
                command.basePackage(),
                command.description(),
                command.architectureStyle(),
                command.modules(),
                command.bootVersion(),
                command.javaVersion(),
                command.kit(),
                command.dependencies(),
                command.extras(),
                command.fitnessFunctions(),
                command.bannerText());
    }

    static List<ProjectViolation> violations(List<Violation> violations) {
        return violations.stream()
                .map(violation -> new ProjectViolation(violation.code(), violation.field(), violation.params()))
                .toList();
    }
}
