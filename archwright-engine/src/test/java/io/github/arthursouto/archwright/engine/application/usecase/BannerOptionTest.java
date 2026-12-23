package io.github.arthursouto.archwright.engine.application.usecase;

import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.PreviewResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.application.port.in.Violation;
import io.github.arthursouto.archwright.engine.application.port.in.Warning;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import io.github.arthursouto.archwright.engine.domain.validation.TestClock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** BR-006, BR-056 e BR-057: o banner gerado, com e sem logs-json, e os textos que não valem. */
class BannerOptionTest {

    private static final String BANNER = "src/main/resources/banner.txt";

    @TempDir
    Path workspace;

    private ArchwrightEngine engine() {
        return ArchwrightEngine.builder().offline(true).cacheDirectory(workspace.resolve("cache")).clock(TestClock.fixed()).build();
    }

    private static ProjectRequest request(String boot, String banner, String... dependencies) {
        return new ProjectRequest(
                "pedido-api", "com.acme", null, "", "HEXAGONAL_LAYERED", List.of(),
                boot, boot.startsWith("2.7") ? "8" : "21", "NONE", List.of(dependencies), List.of(), false, banner);
    }

    private Path generate(ProjectRequest request) throws IOException {
        Path out = Files.createDirectory(workspace.resolve("out-" + System.nanoTime()));
        GenerationResult result = engine().generateProject().generate(request, new ExportTarget(ExportFormat.FOLDER, out, false));

        assertThat(result).isInstanceOf(GenerationResult.Success.class);

        return out.resolve("pedido-api");
    }

    private static String read(Path project, String path) throws IOException {
        return Files.readString(project.resolve(path));
    }

    @Test
    @DisplayName("BR-056 texto padrão: banner.txt com o desenho, o nome do projeto e o placeholder do Boot intactos")
    void generatesTheBannerForTheDefaultText() throws IOException {
        Path project = generate(request("3.5.16", "arthur-souto", "web"));
        String banner = read(project, BANNER);
        List<String> lines = banner.lines().toList();

        assertThat(lines.subList(0, 5)).containsExactlyElementsOf(
                io.github.arthursouto.archwright.engine.domain.banner.AsciiBanner.render(
                        new io.github.arthursouto.archwright.engine.domain.model.BannerText("arthur-souto")));
        assertThat(lines.get(5)).isEmpty();
        assertThat(lines.get(6)).isEqualTo("pedido-api :: Spring Boot ${spring-boot.version}");
        assertThat(banner).endsWith("\n").doesNotContain("\r");
        assertThat(lines).allSatisfy(line -> assertThat(line.length()).isLessThanOrEqualTo(120));
    }

    @Test
    @DisplayName("BR-056 o Mustache não toca no placeholder ${spring-boot.version} em nenhuma linha")
    void keepsThePlaceholderOnEveryLine() throws IOException {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            assertThat(read(generate(request(boot, "app")), BANNER)).as(boot).contains("${spring-boot.version}");
        }
    }

    @Test
    @DisplayName("BR-056 texto alterado muda o desenho; maiúsculas e minúsculas dão o mesmo banner")
    void changedTextChangesTheArt() throws IOException {
        String first = read(generate(request("3.5.16", "Meu API_v2.0")), BANNER);
        String second = read(generate(request("3.5.16", "MEU API_V2.0")), BANNER);

        assertThat(first).isEqualTo(second);
        assertThat(first).isNotEqualTo(read(generate(request("3.5.16", "arthur-souto")), BANNER));
    }

    @Test
    @DisplayName("BR-056 vazio, nulo e só espaços: sem banner.txt e sem seção Banner no README")
    void emptyTextGeneratesNoBanner() throws IOException {
        for (String text : new String[] {"", "   ", null}) {
            Path project = generate(request("3.5.16", text, "web"));

            assertThat(project.resolve(BANNER)).as("[%s]", text).doesNotExist();
            assertThat(read(project, "README.md")).as("[%s]", text).doesNotContain("## Banner");
        }
    }

    @Test
    @DisplayName("BR-006 texto inválido: falha com INVALID_BANNER_TEXT no campo bannerText e nada é gravado")
    void invalidTextFailsAndWritesNothing() throws IOException {
        for (String text : new String[] {"a".repeat(21), "açaí", "a@b", "${x}"}) {
            Path out = Files.createDirectory(workspace.resolve("bad-" + System.nanoTime()));
            GenerationResult result = engine().generateProject()
                    .generate(request("3.5.16", text, "web"), new ExportTarget(ExportFormat.FOLDER, out, false));

            assertThat(result).as(text).isInstanceOf(GenerationResult.Failure.class);
            assertThat(((GenerationResult.Failure) result).violations()).as(text).extracting(Violation::code, Violation::field)
                    .containsExactly(org.assertj.core.groups.Tuple.tuple("INVALID_BANNER_TEXT", "bannerText"));
            assertThat(((GenerationResult.Failure) result).violations().getFirst().params()).containsEntry("max", "20");
            try (var entries = Files.list(out)) {
                assertThat(entries.toList()).as(text).isEmpty();
            }
        }
    }

    @Test
    @DisplayName("BR-006 o trim vale: espaços nas pontas não contam para os 20 caracteres")
    void stripsBeforeCountingCharacters() throws IOException {
        assertThat(generate(request("3.5.16", "  " + "a".repeat(20) + "  ", "web")).resolve(BANNER)).exists();
    }

    @Test
    @DisplayName("BR-057 sem logs-json: sem aviso e o README só diz que basta editar o banner.txt")
    void withoutJsonLogsThereIsNoWarningNorForceInstruction() throws IOException {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            PreviewResult.Preview preview = (PreviewResult.Preview) engine().previewProject().preview(request(boot, "arthur", "web"));
            String readme = read(generate(request(boot, "arthur", "web")), "README.md");

            assertThat(preview.warnings()).extracting(Warning::code).as(boot).doesNotContain("BANNER_HIDDEN_BY_JSON_LOGS");
            assertThat(preview.bannerHiddenByJsonLogs()).as(boot).isFalse();
            assertThat(readme).as(boot).contains("## Banner", "basta editar esse arquivo").doesNotContain("banner-mode");
        }
    }

    @Test
    @DisplayName("BR-057 com logs-json: banner.txt é gerado, avisa BANNER_HIDDEN_BY_JSON_LOGS e o preview indica que não aparece")
    void withJsonLogsTheBannerIsGeneratedButHidden() throws IOException {
        for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
            ProjectRequest request = request(boot, "arthur", "web", "logs-json");
            PreviewResult.Preview preview = (PreviewResult.Preview) engine().previewProject().preview(request);

            assertThat(preview.warnings()).extracting(Warning::code).as(boot).contains("BANNER_HIDDEN_BY_JSON_LOGS");
            assertThat(preview.bannerHiddenByJsonLogs()).as(boot).isTrue();
            assertThat(preview.paths()).as(boot).contains(BANNER);
            assertThat(generate(request).resolve(BANNER)).as(boot).exists();
        }
    }

    @Test
    @DisplayName("BR-057 sem texto de banner, logs-json não avisa nada sobre banner")
    void noBannerNoWarning() {
        PreviewResult.Preview preview = (PreviewResult.Preview) engine().previewProject().preview(request("3.5.16", "", "web", "logs-json"));

        assertThat(preview.warnings()).extracting(Warning::code).doesNotContain("BANNER_HIDDEN_BY_JSON_LOGS");
        assertThat(preview.banner()).isEmpty();
        assertThat(preview.bannerHiddenByJsonLogs()).isFalse();
    }

    @Test
    @DisplayName("BR-057 README: em todas as linhas manda trocar o \"off\" por console e avisa das linhas que não são JSON")
    void readmeExplainsHowToForceTheBannerOnEveryLine() throws IOException {
        for (String boot : List.of("2.7.18", "3.0.13", "3.3.13", "3.4.13", "3.5.16", "4.0.11", "4.2.1")) {
            String readme = read(generate(request(boot, "arthur", "web", "logs-json")), "README.md");

            assertThat(readme).as(boot).contains("troque o valor `\"off\"` por `console`", "linhas que **não são JSON**");
        }
    }

    @Test
    @DisplayName("BR-057 README: logs-json sem texto de banner não fala de banner")
    void readmeSaysNothingAboutBannerWithoutText() throws IOException {
        assertThat(read(generate(request("3.5.16", "", "web", "logs-json")), "README.md")).doesNotContain("## Banner");
    }

    @Test
    @DisplayName("BR-056 preview: o banner com a versão do Boot no lugar do placeholder")
    void previewShowsTheBannerWithTheBootVersion() {
        PreviewResult.Preview preview = (PreviewResult.Preview) engine().previewProject().preview(request("3.5.16", "arthur", "web"));

        assertThat(preview.banner()).contains("pedido-api :: Spring Boot 3.5.16").doesNotContain("${spring-boot.version}");
        assertThat(preview.paths()).contains(BANNER);
    }
}
