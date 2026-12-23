package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.ProjectPreview;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;
import java.util.Map;

@Schema(description = "O que o projeto teria, sem gerar nada.")
public record PreviewResponse(
        @Schema(description = "Arquivos do projeto, ordenados por caminho") List<FileItem> files,
        @Schema(description = "Dependências Maven resolvidas para a linha do Boot escolhida") List<DependencyItem> dependencies,
        @Schema(description = "Fitness functions que o projeto traria") List<RuleItem> fitnessRules,
        @Schema(description = "Avisos que não impedem a geração") List<WarningItem> warnings,
        @Schema(description = "Conteúdo do banner.txt, com a versão do Boot já preenchida; vazio sem banner", example = "") String banner,
        @Schema(description = "O banner existe, mas não aparece no console com logs JSON") boolean bannerHiddenByJsonLogs) {

    static PreviewResponse from(ProjectPreview preview) {
        return new PreviewResponse(
                preview.files().stream().map(file -> new FileItem(file.path(), file.lines(), file.description())).toList(),
                preview.dependencies().stream()
                        .map(dependency -> new DependencyItem(
                                dependency.id(), dependency.groupId(), dependency.artifactId(), dependency.version(),
                                dependency.scope()))
                        .toList(),
                preview.fitnessRules().stream().map(rule -> new RuleItem(rule.id(), rule.testClass(), rule.description())).toList(),
                preview.warnings().stream().map(warning -> new WarningItem(warning.code(), warning.params())).toList(),
                preview.banner(),
                preview.bannerHiddenByJsonLogs());
    }

    public record FileItem(
            @Schema(example = "pom.xml") String path,
            @Schema(description = "Linhas do arquivo como seria gravado", example = "92") int lines,
            @Schema(description = "Propósito do pacote, nos package-info; vazio nos demais arquivos") String description) {
    }

    public record DependencyItem(
            @Schema(example = "web") String id,
            @Schema(example = "org.springframework.boot") String groupId,
            @Schema(example = "spring-boot-starter-webmvc") String artifactId,
            @Schema(description = "Nulo quando a versão é gerenciada pelo BOM do Spring Boot") String version,
            @Schema(example = "compile") String scope) {
    }

    public record RuleItem(
            @Schema(example = "FF-LAY-01") String id,
            @Schema(example = "HexagonalLayersTest") String testClass,
            String description) {
    }

    public record WarningItem(
            @Schema(example = "TRACING_WITHOUT_ENTRYPOINT") String code,
            Map<String, String> params) {
    }
}
