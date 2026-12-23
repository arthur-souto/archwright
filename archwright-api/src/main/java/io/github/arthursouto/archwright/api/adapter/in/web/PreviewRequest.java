package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Escolhas do projeto. Todos os campos são opcionais no formato; o motor valida e devolve as violações.")
public record PreviewRequest(
        @Schema(description = "Nome do projeto (BR-001)", example = "pedido-api") String artifactId,
        @Schema(description = "Grupo Maven (BR-002)", example = "com.acme") String groupId,
        @Schema(description = "Pacote base; vazio usa o padrão derivado do grupo e do projeto (BR-003)", example = "com.acme.pedidoapi") String basePackage,
        @Schema(description = "Descrição de uma linha, até 255 caracteres (BR-004)", example = "API de pedidos") String description,
        @Schema(description = "Estilo de arquitetura (BR-010)", example = "HEXAGONAL_MODULAR", allowableValues = {"HEXAGONAL_MODULAR", "HEXAGONAL_LAYERED"}) String architectureStyle,
        @Schema(description = "Módulos (modular) ou agregados (em camadas) (BR-011, BR-012)", example = "[\"pedidos\", \"pagamentos\"]") List<String> modules,
        @Schema(description = "Versão do Spring Boot, no formato x.y.z (BR-020)", example = "4.2.1") String bootVersion,
        @Schema(description = "Versão do Java (BR-021)", example = "25") String javaVersion,
        @Schema(description = "Kit de dependências (BR-031)", example = "BASIC", allowableValues = {"NONE", "BASIC"}) String kit,
        @Schema(description = "Ids de dependências do catálogo (BR-030)", example = "[\"web\", \"validation\", \"actuator\"]") List<String> dependencies,
        @Schema(description = "Extras do projeto gerado (BR-034)", example = "[\"github-actions\"]") List<String> extras,
        @Schema(description = "Gera as fitness functions ArchUnit; padrão true (BR-040)", example = "true", defaultValue = "true") Boolean fitnessFunctions,
        @Schema(description = "Texto do banner, até 20 caracteres; vazio não gera banner (BR-006)", example = "pedido-api") String bannerText) {

    public PreviewRequest {
        modules = modules == null ? List.of() : modules;
        dependencies = dependencies == null ? List.of() : dependencies;
        extras = extras == null ? List.of() : extras;
        fitnessFunctions = fitnessFunctions == null || fitnessFunctions;
    }

    PreviewCommand toCommand() {
        return new PreviewCommand(
                artifactId, groupId, basePackage, description, architectureStyle, modules, bootVersion, javaVersion,
                kit, dependencies, extras, fitnessFunctions, bannerText);
    }
}
