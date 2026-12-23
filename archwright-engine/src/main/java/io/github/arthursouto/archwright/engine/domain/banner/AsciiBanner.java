package io.github.arthursouto.archwright.engine.domain.banner;

import io.github.arthursouto.archwright.engine.domain.model.BannerText;

import java.util.ArrayList;
import java.util.List;

/** Desenha o texto do banner (BR-056): pura, determinística, sem E/S. Um espaço separa os caracteres. */
public final class AsciiBanner {

    private AsciiBanner() {
    }

    /** Linhas do desenho, sem espaços no fim; lista vazia para texto vazio. */
    public static List<String> render(BannerText text) {
        if (text.isEmpty()) {
            return List.of();
        }

        List<String> rows = new ArrayList<>();

        for (int row = 0; row < AsciiFont.HEIGHT; row++) {
            StringBuilder line = new StringBuilder();

            for (int index = 0; index < text.value().length(); index++) {
                if (index > 0) {
                    line.append(' ');
                }

                line.append(AsciiFont.glyph(text.value().charAt(index)).get(row));
            }

            rows.add(line.toString().stripTrailing());
        }

        return List.copyOf(rows);
    }

    public static String asText(BannerText text) {
        return String.join("\n", render(text));
    }
}
