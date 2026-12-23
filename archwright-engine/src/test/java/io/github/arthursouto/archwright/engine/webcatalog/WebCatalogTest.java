package io.github.arthursouto.archwright.engine.webcatalog;

import io.github.arthursouto.archwright.engine.application.port.in.ArchitectureStyleOption;
import io.github.arthursouto.archwright.engine.application.port.in.BootVersionOption;
import io.github.arthursouto.archwright.engine.application.port.in.CatalogQuery;
import io.github.arthursouto.archwright.engine.application.port.in.DependencyOption;
import io.github.arthursouto.archwright.engine.application.port.in.FitnessRuleSummary;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.yaml.snakeyaml.Yaml;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;

class WebCatalogTest {

    private static final String OUTPUT_PROPERTY = "web.catalog.output";
    private static final Path COMMITTED = Path.of("..", "archwright-web", "src", "app", "core", "catalog", "catalog.generated.json");
    private static final String PROFILES = "/archwright/catalog/boot-profiles.yaml";

    @TempDir
    Path workspace;

    private String generate() throws IOException {
        Clock fixed = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC);
        CatalogQuery catalog = ArchwrightEngine.builder()
                .offline(true)
                .cacheDirectory(workspace.resolve("cache"))
                .clock(fixed)
                .build()
                .catalog();

        return JsonWriter.write(WebCatalog.of(catalog, supportEnds()));
    }

    private static Map<String, String> supportEnds() throws IOException {
        try (InputStream input = WebCatalogTest.class.getResourceAsStream(PROFILES)) {
            Map<String, String> ends = new TreeMap<>();
            Iterable<Object> documents = new Yaml().loadAll(input);

            for (Object document : documents) {
                collect(document, ends);
            }

            return ends;
        }
    }

    @SuppressWarnings("unchecked")
    private static void collect(Object node, Map<String, String> ends) {
        if (node instanceof List<?> list) {
            list.forEach(item -> collect(item, ends));
        } else if (node instanceof Map<?, ?> map) {
            Map<String, Object> entry = (Map<String, Object>) map;

            if (entry.containsKey("line") && entry.containsKey("freeSupportEnd")) {
                ends.put(String.valueOf(entry.get("line")), String.valueOf(entry.get("freeSupportEnd")));
            } else {
                entry.values().forEach(value -> collect(value, ends));
            }
        }
    }

    @Test
    @DisplayName("o catálogo do client web não depende da data e todas as linhas têm o fim do suporte")
    void everyLineHasItsSupportEnd() throws IOException {
        String json = generate();

        assertThat(json).contains("\"freeSupportEnd\": \"");
        assertThat(json).doesNotContain("\"legacy\"").doesNotContain("fetchedAt");
        assertThat(generate()).isEqualTo(json);
    }

    @Test
    @DisplayName("o JSON commitado do client web está igual ao que o engine gera; use -Dweb.catalog.output=<arquivo> para regerar")
    void committedFileIsUpToDate() throws IOException {
        String json = generate();
        String output = System.getProperty(OUTPUT_PROPERTY);

        if (output != null && !output.isBlank()) {
            Path target = Path.of(output).toAbsolutePath();
            Files.createDirectories(target.getParent());
            Files.writeString(target, json, StandardCharsets.UTF_8);
            return;
        }

        assertThat(COMMITTED).as("o arquivo commitado do catálogo do client web").exists();
        assertThat(Files.readString(COMMITTED, StandardCharsets.UTF_8))
                .as("catalog.generated.json desatualizado: rode ./mvnw -pl archwright-engine test -Dtest=WebCatalogTest -Dweb.catalog.output=%s", COMMITTED)
                .isEqualTo(json);
    }

    private static final class WebCatalog {

        static Map<String, Object> of(CatalogQuery catalog, Map<String, String> supportEnds) {
            List<BootVersionOption> versions = catalog.bootVersions().versions();
            List<BootVersionOption> latestOfLines = versions.stream().filter(BootVersionOption::latestOfLine).toList();
            BootVersionOption newest = latestOfLines.get(0);

            Map<String, Object> root = new LinkedHashMap<>();
            root.put("architectureStyles", catalog.architectureStyles().stream().map(WebCatalog::style).toList());
            root.put("boot", boot(catalog, versions, latestOfLines, supportEnds));
            root.put("kits", catalog.kits().stream().map(kit -> map("id", kit.id(), "label", kit.label(), "dependencies", kit.dependencies())).toList());
            root.put("dependencies", dependencies(catalog, latestOfLines));
            root.put("extras", catalog.extras().stream().map(extra -> map("id", extra.id(), "label", extra.label(), "requires", extra.requires())).toList());
            root.put("fitnessRules", fitnessRules(catalog, newest.version()));

            return root;
        }

        private static Map<String, Object> style(ArchitectureStyleOption style) {
            return map("id", style.id(), "label", style.label(), "description", style.description(),
                    "modulesLabel", style.modulesLabel(), "modulesRequired", style.modulesRequired());
        }

        private static Map<String, Object> boot(
                CatalogQuery catalog, List<BootVersionOption> versions, List<BootVersionOption> latestOfLines, Map<String, String> supportEnds) {
            List<Object> lines = new ArrayList<>();

            for (BootVersionOption latest : latestOfLines) {
                String end = supportEnds.get(latest.line());
                assertThat(end).as("fim do suporte da linha %s", latest.line()).isNotNull();

                lines.add(map(
                        "line", latest.line(),
                        "latestVersion", latest.version(),
                        "freeSupportEnd", end,
                        "java", catalog.javaVersions(latest.version()).stream()
                                .map(java -> map("version", java.version(), "lts", java.lts(), "aboveTested", java.aboveTested(), "isDefault", java.isDefault()))
                                .toList()));
            }

            return map(
                    "versions", versions.stream().map(version -> map("version", version.version(), "line", version.line())).toList(),
                    "lines", lines);
        }

        private static List<Object> dependencies(CatalogQuery catalog, List<BootVersionOption> latestOfLines) {
            Map<String, DependencyOption> definitions = new LinkedHashMap<>();
            Map<String, List<String>> lines = new LinkedHashMap<>();

            for (BootVersionOption latest : latestOfLines) {
                for (DependencyOption option : catalog.dependencies(latest.version())) {
                    definitions.putIfAbsent(option.id(), option);
                    lines.computeIfAbsent(option.id(), id -> new ArrayList<>()).add(latest.line());
                }
            }

            return definitions.values().stream()
                    .<Object>map(option -> map(
                            "id", option.id(), "label", option.label(), "description", option.description(),
                            "group", option.group(), "implies", option.implies(), "lines", lines.get(option.id())))
                    .toList();
        }

        private static Map<String, Object> fitnessRules(CatalogQuery catalog, String bootVersion) {
            Map<String, Object> byStyle = new LinkedHashMap<>();
            List<String> dependencyIds = catalog.dependencies(bootVersion).stream().map(DependencyOption::id).toList();

            for (ArchitectureStyleOption style : catalog.architectureStyles()) {
                List<FitnessRuleSummary> base = catalog.fitnessRules(style.id(), List.of(), bootVersion);
                Map<String, Object> byDependency = new LinkedHashMap<>();

                for (String id : dependencyIds) {
                    List<FitnessRuleSummary> extra = catalog.fitnessRules(style.id(), List.of(id), bootVersion).stream()
                            .filter(rule -> !base.contains(rule))
                            .toList();

                    if (!extra.isEmpty()) {
                        byDependency.put(id, rules(extra));
                    }
                }

                byStyle.put(style.id(), map("base", rules(base), "byDependency", byDependency));
            }

            return byStyle;
        }

        private static List<Object> rules(List<FitnessRuleSummary> rules) {
            return rules.stream()
                    .<Object>map(rule -> map("id", rule.id(), "testClass", rule.testClass(), "description", rule.description()))
                    .toList();
        }

        private static Map<String, Object> map(Object... pairs) {
            Map<String, Object> map = new LinkedHashMap<>();

            for (int index = 0; index < pairs.length; index += 2) {
                map.put((String) pairs[index], pairs[index + 1]);
            }

            return map;
        }
    }

    private static final class JsonWriter {

        static String write(Object value) {
            StringBuilder out = new StringBuilder();
            append(out, value, 0);
            return out.append('\n').toString();
        }

        private static void append(StringBuilder out, Object value, int depth) {
            if (value instanceof Map<?, ?> map) {
                appendMap(out, map, depth);
            } else if (value instanceof List<?> list) {
                appendList(out, list, depth);
            } else if (value instanceof String text) {
                appendString(out, text);
            } else {
                out.append(value);
            }
        }

        private static void appendMap(StringBuilder out, Map<?, ?> map, int depth) {
            if (map.isEmpty()) {
                out.append("{}");
                return;
            }

            out.append("{\n");
            int index = 0;

            for (Map.Entry<?, ?> entry : map.entrySet()) {
                indent(out, depth + 1);
                appendString(out, String.valueOf(entry.getKey()));
                out.append(": ");
                append(out, entry.getValue(), depth + 1);
                out.append(++index < map.size() ? ",\n" : "\n");
            }

            indent(out, depth);
            out.append('}');
        }

        private static void appendList(StringBuilder out, List<?> list, int depth) {
            if (list.isEmpty()) {
                out.append("[]");
                return;
            }

            if (list.stream().allMatch(item -> item instanceof String)) {
                out.append('[');
                for (int index = 0; index < list.size(); index++) {
                    appendString(out, (String) list.get(index));
                    out.append(index + 1 < list.size() ? ", " : "");
                }
                out.append(']');
                return;
            }

            out.append("[\n");

            for (int index = 0; index < list.size(); index++) {
                indent(out, depth + 1);
                append(out, list.get(index), depth + 1);
                out.append(index + 1 < list.size() ? ",\n" : "\n");
            }

            indent(out, depth);
            out.append(']');
        }

        private static void appendString(StringBuilder out, String text) {
            out.append('"');

            for (char character : text.toCharArray()) {
                switch (character) {
                    case '"' -> out.append("\\\"");
                    case '\\' -> out.append("\\\\");
                    case '\n' -> out.append("\\n");
                    case '\r' -> out.append("\\r");
                    case '\t' -> out.append("\\t");
                    default -> out.append(character < 0x20 ? String.format("\\u%04x", (int) character) : String.valueOf(character));
                }
            }

            out.append('"');
        }

        private static void indent(StringBuilder out, int depth) {
            out.append("  ".repeat(depth));
        }
    }
}
