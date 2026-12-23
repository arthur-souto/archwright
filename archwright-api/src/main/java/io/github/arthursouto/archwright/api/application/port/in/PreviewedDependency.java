package io.github.arthursouto.archwright.api.application.port.in;

public record PreviewedDependency(String id, String groupId, String artifactId, String version, String scope) {
}
