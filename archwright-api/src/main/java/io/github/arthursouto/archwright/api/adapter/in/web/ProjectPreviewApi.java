package io.github.arthursouto.archwright.api.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

@Tag(name = "Projetos", description = "Pré-visualização de projetos Spring Boot com arquitetura hexagonal")
@RequestMapping("/api/projects")
public interface ProjectPreviewApi {

    String PROBLEM_JSON = "application/problem+json";

    @Operation(
            summary = "Pré-visualiza um projeto",
            description = "Valida as escolhas e devolve os arquivos, as dependências, as fitness functions, os avisos e o banner "
                    + "que o projeto teria. Não gera nem grava nada e não acessa a rede.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON_VALUE,
                            examples = @ExampleObject(name = "Projeto em camadas", value = """
                                    {
                                      "artifactId": "pedido-api",
                                      "groupId": "com.acme",
                                      "architectureStyle": "HEXAGONAL_LAYERED",
                                      "modules": ["pedido"],
                                      "bootVersion": "4.2.1",
                                      "javaVersion": "25",
                                      "kit": "NONE",
                                      "dependencies": ["web", "logs-json"],
                                      "bannerText": "pedido-api"
                                    }"""))))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Pré-visualização do projeto",
                    content = @Content(mediaType = MediaType.APPLICATION_JSON_VALUE,
                            schema = @Schema(implementation = PreviewResponse.class),
                            examples = @ExampleObject(value = """
                                    {
                                      "files": [{"path": "pom.xml", "lines": 92, "description": ""}],
                                      "dependencies": [{"id": "web", "groupId": "org.springframework.boot",
                                        "artifactId": "spring-boot-starter-webmvc", "version": null, "scope": "compile"}],
                                      "fitnessRules": [{"id": "FF-LAY-01", "testClass": "HexagonalLayersTest",
                                        "description": "Camadas respeitam a direção das dependências"}],
                                      "warnings": [{"code": "BANNER_HIDDEN_BY_JSON_LOGS", "params": {}}],
                                      "banner": "...",
                                      "bannerHiddenByJsonLogs": true
                                    }"""))),
            @ApiResponse(responseCode = "400", description = "Violações das regras do projeto (VALIDATION_FAILED) ou JSON inválido (INVALID_JSON)",
                    content = @Content(mediaType = PROBLEM_JSON, examples = {
                            @ExampleObject(name = "VALIDATION_FAILED", value = """
                                    {
                                      "type": "about:blank",
                                      "title": "Projeto inválido",
                                      "status": 400,
                                      "detail": "O pedido tem 2 violações.",
                                      "code": "VALIDATION_FAILED",
                                      "violations": [
                                        {"code": "INVALID_ARTIFACT_ID", "field": "artifactId", "params": {}},
                                        {"code": "INVALID_GROUP_ID", "field": "groupId", "params": {}}
                                      ]
                                    }"""),
                            @ExampleObject(name = "INVALID_JSON", value = """
                                    {
                                      "type": "about:blank",
                                      "title": "JSON inválido",
                                      "status": 400,
                                      "detail": "O corpo da requisição não é um JSON válido.",
                                      "code": "INVALID_JSON"
                                    }""")})),
            @ApiResponse(responseCode = "413", description = "Corpo maior que 32 KB (BODY_TOO_LARGE)",
                    content = @Content(mediaType = PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Corpo grande demais",
                              "status": 413,
                              "detail": "O corpo da requisição passa de 32768 bytes.",
                              "code": "BODY_TOO_LARGE"
                            }"""))),
            @ApiResponse(responseCode = "500", description = "Erro inesperado (INTERNAL_ERROR), sem detalhes internos",
                    content = @Content(mediaType = PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Erro interno",
                              "status": 500,
                              "detail": "Ocorreu um erro inesperado.",
                              "code": "INTERNAL_ERROR"
                            }""")))
    })
    @PostMapping(path = "/preview", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    PreviewResponse preview(@RequestBody PreviewRequest request);
}
