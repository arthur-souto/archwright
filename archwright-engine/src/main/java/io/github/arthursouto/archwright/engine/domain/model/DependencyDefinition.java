package io.github.arthursouto.archwright.engine.domain.model;

import java.util.List;

public record DependencyDefinition(
        DependencyId id,
        String label,
        String description,
        String group,
        List<DependencyId> implies,
        List<MavenCoordinate> annotationProcessors,
        boolean entrypoint,
        boolean tracing) {

    public DependencyDefinition(
            DependencyId id,
            String label,
            String description,
            String group,
            List<DependencyId> implies,
            List<MavenCoordinate> annotationProcessors) {
        this(id, label, description, group, implies, annotationProcessors, false, false);
    }

    public DependencyDefinition(DependencyId id, List<DependencyId> implies) {
        this(id, implies, List.of());
    }

    public DependencyDefinition(DependencyId id, List<DependencyId> implies, List<MavenCoordinate> annotationProcessors) {
        this(id, id.value(), "", "", implies, annotationProcessors);
    }

    public DependencyDefinition {
        implies = List.copyOf(implies);
        annotationProcessors = List.copyOf(annotationProcessors);
    }
}
