package io.github.arthursouto.archwright.api.application.port.in;

import java.util.List;

public record ProjectPreview(
        List<PreviewedFile> files,
        List<PreviewedDependency> dependencies,
        List<PreviewedRule> fitnessRules,
        List<ProjectWarning> warnings,
        String banner,
        boolean bannerHiddenByJsonLogs) {

    public ProjectPreview {
        files = List.copyOf(files);
        dependencies = List.copyOf(dependencies);
        fitnessRules = List.copyOf(fitnessRules);
        warnings = List.copyOf(warnings);
    }
}
