package io.github.arthursouto.archwright.engine.domain.model;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BannerTextTest {

    @Test
    @DisplayName("BR-006 texto padrão e texto com os símbolos permitidos são válidos")
    void acceptsTheDefaultAndAllowedSymbols() {
        assertThat(BannerText.parse("arthur-souto")).contains(new BannerText("arthur-souto"));
        assertThat(BannerText.parse("Meu API_v2.0")).contains(new BannerText("Meu API_v2.0"));
    }

    @Test
    @DisplayName("BR-006 o trim vem antes da validação")
    void stripsBeforeValidating() {
        assertThat(BannerText.parse("  arthur  ")).contains(new BannerText("arthur"));
        assertThat(BannerText.parse("12345678901234567890  ")).isPresent();
    }

    @Test
    @DisplayName("BR-006 vazio, só espaços e nulo valem como vazio (sem banner)")
    void blankIsEmpty() {
        assertThat(BannerText.parse("")).contains(BannerText.empty());
        assertThat(BannerText.parse("     ")).contains(BannerText.empty());
        assertThat(BannerText.parse(null)).contains(BannerText.empty());
        assertThat(BannerText.empty().isEmpty()).isTrue();
    }

    @Test
    @DisplayName("BR-006 até 20 caracteres: 20 passa, 21 não")
    void limitsToTwentyCharacters() {
        assertThat(BannerText.parse("a".repeat(20))).isPresent();
        assertThat(BannerText.parse("a".repeat(21))).isEmpty();
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"açaí", "café", "ñ", "a@b", "a/b", "a$b", "${x}", "a+b", "a\tb", "a\nb", "日本", "a,b", "a:b"})
    @DisplayName("BR-006 acento, símbolo fora da lista, tabulação e quebra de linha são inválidos")
    void rejectsAnythingOutsideTheAllowedSet(String raw) {
        assertThat(BannerText.parse(raw)).isEmpty();
    }
}
