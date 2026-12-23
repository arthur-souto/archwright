package io.github.arthursouto.archwright.engine.config;

import io.github.arthursouto.archwright.engine.application.port.in.ExportFormat;
import io.github.arthursouto.archwright.engine.application.port.in.ExportTarget;
import io.github.arthursouto.archwright.engine.application.port.in.GenerationResult;
import io.github.arthursouto.archwright.engine.application.port.in.ProjectRequest;
import io.github.arthursouto.archwright.engine.domain.validation.TestClock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.net.ProxySelector;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** Um projeto completo, com logs-json e banner, gerado sem internet e sem cache (as listas vêm embutidas no engine). */
class OfflineFullProjectTest {

    @TempDir
    Path workspace;

    @Test
    @DisplayName("BR-050 projeto completo com logs-json e banner, offline e sem cache, nos dois estilos e em quatro linhas")
    void generatesAFullProjectWithoutNetworkOrCache() throws IOException {
        Path cache = workspace.resolve("cache-que-nao-existe");
        ProxySelector before = ProxySelector.getDefault();
        ProxySelector.setDefault(new ProxySelector() {
            @Override
            public List<java.net.Proxy> select(URI uri) {
                throw new AssertionError("acesso à rede em modo offline: " + uri);
            }

            @Override
            public void connectFailed(URI uri, java.net.SocketAddress address, IOException failure) {
            }
        });

        try {
            ArchwrightEngine engine = ArchwrightEngine.builder()
                    .offline(true).cacheDirectory(cache).clock(TestClock.fixed()).build();

            for (String boot : List.of("2.7.18", "3.3.13", "3.5.16", "4.2.1")) {
                for (String style : List.of("HEXAGONAL_LAYERED", "HEXAGONAL_MODULAR")) {
                    Path out = Files.createTempDirectory(workspace, "out");
                    ProjectRequest request = new ProjectRequest(
                            "pedido-api", "com.acme", null, "API de pedidos", style,
                            style.equals("HEXAGONAL_MODULAR") ? List.of("pedidos", "pagamentos") : List.of("pedido"),
                            boot, boot.startsWith("2.7") ? "8" : boot.startsWith("4.") ? "25" : "21", "BASIC",
                            List.of("web", "validation", "actuator", "jpa", "flyway", "lombok", "logs-json"),
                            List.of("docker-compose", "github-actions"), true, "arthur-souto");

                    GenerationResult result = engine.generateProject()
                            .generate(request, new ExportTarget(ExportFormat.FOLDER, out, false));

                    assertThat(result).as(boot + style).isInstanceOf(GenerationResult.Success.class);
                    Path project = out.resolve("pedido-api");
                    assertThat(project.resolve("pom.xml")).as(boot + style).isRegularFile();
                    assertThat(project.resolve("src/main/resources/banner.txt")).as(boot + style).isRegularFile();
                    assertThat(project.resolve("src/main/resources/logback-spring.xml")).as(boot + style).isRegularFile();
                    assertThat(project.resolve("src/main/resources/application.yaml")).as(boot + style).isRegularFile();
                    try (Stream<Path> files = Files.walk(project)) {
                        assertThat(files.map(path -> path.getFileName().toString()))
                                .as(boot + style).contains("JsonLog.java", "README.md");
                    }
                }
            }

            assertThat(cache).as("o modo offline não cria nem usa cache").doesNotExist();
        } finally {
            ProxySelector.setDefault(before);
        }
    }
}
