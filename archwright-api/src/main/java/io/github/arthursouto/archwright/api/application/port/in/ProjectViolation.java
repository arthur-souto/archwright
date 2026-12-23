package io.github.arthursouto.archwright.api.application.port.in;

import java.util.Map;

public record ProjectViolation(String code, String field, Map<String, String> params) {

    public ProjectViolation {
        params = Map.copyOf(params);
    }
}
