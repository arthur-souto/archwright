package io.github.arthursouto.archwright.api.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;

@Tag(name = "Saúde", description = "Verificação de que a API está de pé")
public interface HealthApi {

    @Operation(summary = "Verifica se a API responde", description = "Resposta mínima: não chama o motor.")
    @ApiResponse(responseCode = "200", description = "A API está de pé",
            content = @Content(mediaType = MediaType.APPLICATION_JSON_VALUE,
                    examples = @ExampleObject(value = "{\"status\": \"UP\"}")))
    @GetMapping(path = "/health", produces = MediaType.APPLICATION_JSON_VALUE)
    HealthResponse health();
}
