package io.github.arthursouto.archwright.api.adapter.in.web;

import org.springframework.web.bind.annotation.RestController;

@RestController
final class HealthController implements HealthApi {

    private static final HealthResponse UP = new HealthResponse("UP");

    @Override
    public HealthResponse health() {
        return UP;
    }
}
