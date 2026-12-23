package io.github.arthursouto.archwright.engine.domain.banner;

import io.github.arthursouto.archwright.engine.domain.model.BannerText;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class AsciiBannerTest {

    private static final String ALLOWED =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -_.";

    @Test
    @DisplayName("BR-056 todo caractere permitido pelo BR-006 tem desenho, de 5 linhas e largura uniforme")
    void everyAllowedCharacterHasAGlyph() {
        for (char character : ALLOWED.toCharArray()) {
            List<String> glyph = AsciiFont.glyph(character);

            assertThat(glyph).as("'%s'", character).hasSize(AsciiFont.HEIGHT);
            assertThat(glyph.stream().map(String::length).collect(Collectors.toSet())).as("'%s'", character).hasSize(1);
        }
    }

    @Test
    @DisplayName("BR-056 a fonte cobre exatamente o conjunto permitido (maiúsculas, números, espaço, - _ .)")
    void fontSupportsExactlyTheAllowedSet() {
        Set<Character> expected = ALLOWED.toUpperCase().chars().mapToObj(code -> (char) code).collect(Collectors.toSet());

        assertThat(AsciiFont.supported()).isEqualTo(expected);
    }

    @Test
    @DisplayName("BR-056 nenhum desenho usa $, { ou } (placeholders do Spring) nem tabulação")
    void glyphsNeverContainPlaceholderCharacters() {
        for (char character : AsciiFont.supported()) {
            assertThat(String.join("", AsciiFont.glyph(character))).doesNotContain("$", "{", "}", "\t");
        }
    }

    @Test
    @DisplayName("BR-056 20 caracteres, mesmo os mais largos, cabem em 120 colunas")
    void twentyCharactersFitIn120Columns() {
        for (String text : List.of("W".repeat(20), "M".repeat(20), "0".repeat(20), "Q".repeat(20), "-".repeat(20))) {
            List<String> rows = AsciiBanner.render(new BannerText(text));

            assertThat(rows).hasSize(AsciiFont.HEIGHT);
            assertThat(rows).allSatisfy(row -> assertThat(row.length()).isLessThanOrEqualTo(120));
        }
    }

    @Test
    @DisplayName("BR-056 minúsculas são desenhadas como maiúsculas")
    void lowercaseUsesTheUppercaseGlyphs() {
        assertThat(AsciiBanner.render(new BannerText("arthur-souto")))
                .isEqualTo(AsciiBanner.render(new BannerText("ARTHUR-SOUTO")));
    }

    @Test
    @DisplayName("BR-056 texto vazio não desenha nada; sem espaços no fim das linhas; determinístico")
    void rendersNothingForEmptyAndNoTrailingSpaces() {
        assertThat(AsciiBanner.render(BannerText.empty())).isEmpty();

        List<String> rows = AsciiBanner.render(new BannerText("a b"));

        assertThat(rows).allSatisfy(row -> assertThat(row).isEqualTo(row.stripTrailing()));
        assertThat(AsciiBanner.render(new BannerText("a b"))).isEqualTo(rows);
    }

    @Test
    @DisplayName("BR-056 desenho de referência: a letra A")
    void drawsALetterA() {
        assertThat(AsciiBanner.asText(new BannerText("A"))).isEqualTo(String.join("\n",
                " ###",
                "#   #",
                "#####",
                "#   #",
                "#   #"));
    }
}
