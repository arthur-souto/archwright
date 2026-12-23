package io.github.arthursouto.archwright.api.application.port.in;

import java.util.Map;

public record ProjectWarning(String code, Map<String, String> params) {

    public ProjectWarning {
        params = Map.copyOf(params);
    }
}
