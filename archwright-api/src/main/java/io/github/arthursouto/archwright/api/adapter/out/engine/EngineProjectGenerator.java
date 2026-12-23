package io.github.arthursouto.archwright.api.adapter.out.engine;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewedDependency;
import io.github.arthursouto.archwright.api.application.port.in.PreviewedFile;
import io.github.arthursouto.archwright.api.application.port.in.PreviewedRule;
import io.github.arthursouto.archwright.api.application.port.in.ProjectPreview;
import io.github.arthursouto.archwright.api.application.port.in.ProjectWarning;
import io.github.arthursouto.archwright.api.application.port.out.ProjectGenerator;
import io.github.arthursouto.archwright.engine.application.port.in.PreviewProjectQuery;
import io.github.arthursouto.archwright.engine.application.port.in.PreviewResult;

public final class EngineProjectGenerator implements ProjectGenerator {

    private final PreviewProjectQuery engine;

    public EngineProjectGenerator(PreviewProjectQuery engine) {
        this.engine = engine;
    }

    @Override
    public PreviewOutcome preview(PreviewCommand command) {
        return switch (engine.preview(EngineRequests.of(command))) {
            case PreviewResult.Preview preview -> new PreviewOutcome.Generated(project(preview));
            case PreviewResult.Failure failure -> new PreviewOutcome.Rejected(EngineRequests.violations(failure.violations()));
        };
    }

    private ProjectPreview project(PreviewResult.Preview preview) {
        return new ProjectPreview(
                preview.files().stream()
                        .map(file -> new PreviewedFile(file.path(), file.lines(), file.description()))
                        .toList(),
                preview.dependencies().stream()
                        .map(dependency -> new PreviewedDependency(
                                dependency.id(), dependency.groupId(), dependency.artifactId(),
                                dependency.version(), dependency.scope()))
                        .toList(),
                preview.fitnessRules().stream()
                        .map(rule -> new PreviewedRule(rule.id(), rule.testClass(), rule.description()))
                        .toList(),
                preview.warnings().stream()
                        .map(warning -> new ProjectWarning(warning.code(), warning.params()))
                        .toList(),
                preview.banner(),
                preview.bannerHiddenByJsonLogs());
    }
}
