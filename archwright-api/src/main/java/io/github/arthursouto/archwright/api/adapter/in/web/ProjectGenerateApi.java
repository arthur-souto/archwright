package io.github.arthursouto.archwright.api.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;

@Tag(name = "Projetos")
@RequestMapping("/api/projects")
public interface ProjectGenerateApi {

    String ZIP = "application/zip";

    @Operation(
            summary = "Gera o projeto em um ZIP",
            description = "Recebe o mesmo corpo do preview e devolve o projeto completo, com o mvnw executável, em um arquivo ZIP. "
                    + "Os avisos aparecem só no preview. Não acessa a rede e não guarda nada no servidor.",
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
            @ApiResponse(responseCode = "200",
                    description = "ZIP do projeto, com Content-Disposition attachment, Content-Length e Cache-Control no-store",
                    content = @Content(mediaType = ZIP, schema = @Schema(type = "string", format = "binary"))),
            @ApiResponse(responseCode = "400", description = "Violações das regras do projeto (VALIDATION_FAILED) ou JSON inválido (INVALID_JSON)",
                    content = @Content(mediaType = ProjectPreviewApi.PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Projeto inválido",
                              "status": 400,
                              "detail": "O pedido tem 1 violação.",
                              "code": "VALIDATION_FAILED",
                              "violations": [
                                {"code": "INVALID_ARTIFACT_ID", "field": "artifactId", "params": {}}
                              ]
                            }"""))),
            @ApiResponse(responseCode = "413", description = "Corpo maior que 32 KB (BODY_TOO_LARGE)",
                    content = @Content(mediaType = ProjectPreviewApi.PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Corpo grande demais",
                              "status": 413,
                              "detail": "O corpo da requisição passa de 32768 bytes.",
                              "code": "BODY_TOO_LARGE"
                            }"""))),
            @ApiResponse(responseCode = "500", description = "Erro inesperado (INTERNAL_ERROR), sem detalhes internos",
                    content = @Content(mediaType = ProjectPreviewApi.PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Erro interno",
                              "status": 500,
                              "detail": "Ocorreu um erro inesperado.",
                              "code": "INTERNAL_ERROR"
                            }"""))),
            @ApiResponse(responseCode = "503", description = "Operações simultâneas demais (BUSY); tente de novo depois do Retry-After",
                    content = @Content(mediaType = ProjectPreviewApi.PROBLEM_JSON, examples = @ExampleObject(value = """
                            {
                              "type": "about:blank",
                              "title": "Servidor ocupado",
                              "status": 503,
                              "detail": "Há operações demais em andamento. Tente de novo em instantes.",
                              "code": "BUSY"
                            }""")))
    })
    @PostMapping(path = "/generate", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<byte[]> generate(@RequestBody PreviewRequest request);
}
