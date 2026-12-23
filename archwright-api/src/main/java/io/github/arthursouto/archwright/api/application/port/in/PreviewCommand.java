package io.github.arthursouto.archwright.api.application.port.in;

import java.util.List;

public record PreviewCommand(
        String artifactId,
        String groupId,
        String basePackage,
        String description,
        String architectureStyle,
        List<String> modules,
        String bootVersion,
        String javaVersion,
        String kit,
        List<String> dependencies,
        List<String> extras,
        boolean fitnessFunctions,
        String bannerText) {

    public PreviewCommand {
        modules = List.copyOf(modules);
        dependencies = List.copyOf(dependencies);
        extras = List.copyOf(extras);
    }
}
