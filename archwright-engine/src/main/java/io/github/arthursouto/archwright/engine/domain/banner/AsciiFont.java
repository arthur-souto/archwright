package io.github.arthursouto.archwright.engine.domain.banner;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Fonte embutida do banner: 5 linhas por caractere, só com `#` e espaço. Cobre exatamente os caracteres que o
 * BR-006 aceita (letras, números, espaço, `-`, `_` e `.`). Nenhum desenho usa `$`, `{` ou `}`, que o Spring
 * interpretaria como placeholder no banner.txt.
 */
public final class AsciiFont {

    public static final int HEIGHT = 5;

    private static final Map<Character, List<String>> GLYPHS = glyphs();

    private AsciiFont() {
    }

    /** Linhas do desenho de um caractere; minúsculas usam o desenho da maiúscula. */
    public static List<String> glyph(char character) {
        List<String> rows = GLYPHS.get(Character.toUpperCase(character));

        if (rows == null) {
            throw new IllegalArgumentException("no glyph for character: " + character);
        }

        return rows;
    }

    public static Set<Character> supported() {
        return Set.copyOf(GLYPHS.keySet());
    }

    private static Map<Character, List<String>> glyphs() {
        Map<Character, List<String>> glyphs = new LinkedHashMap<>();

        put(glyphs, 'A',
                " ### ",
                "#   #",
                "#####",
                "#   #",
                "#   #");
        put(glyphs, 'B',
                "#### ",
                "#   #",
                "#### ",
                "#   #",
                "#### ");
        put(glyphs, 'C',
                " ####",
                "#    ",
                "#    ",
                "#    ",
                " ####");
        put(glyphs, 'D',
                "#### ",
                "#   #",
                "#   #",
                "#   #",
                "#### ");
        put(glyphs, 'E',
                "#####",
                "#    ",
                "#### ",
                "#    ",
                "#####");
        put(glyphs, 'F',
                "#####",
                "#    ",
                "#### ",
                "#    ",
                "#    ");
        put(glyphs, 'G',
                " ####",
                "#    ",
                "#  ##",
                "#   #",
                " ####");
        put(glyphs, 'H',
                "#   #",
                "#   #",
                "#####",
                "#   #",
                "#   #");
        put(glyphs, 'I',
                "#####",
                "  #  ",
                "  #  ",
                "  #  ",
                "#####");
        put(glyphs, 'J',
                "  ###",
                "    #",
                "    #",
                "#   #",
                " ### ");
        put(glyphs, 'K',
                "#   #",
                "#  # ",
                "###  ",
                "#  # ",
                "#   #");
        put(glyphs, 'L',
                "#    ",
                "#    ",
                "#    ",
                "#    ",
                "#####");
        put(glyphs, 'M',
                "#   #",
                "## ##",
                "# # #",
                "#   #",
                "#   #");
        put(glyphs, 'N',
                "#   #",
                "##  #",
                "# # #",
                "#  ##",
                "#   #");
        put(glyphs, 'O',
                " ### ",
                "#   #",
                "#   #",
                "#   #",
                " ### ");
        put(glyphs, 'P',
                "#### ",
                "#   #",
                "#### ",
                "#    ",
                "#    ");
        put(glyphs, 'Q',
                " ### ",
                "#   #",
                "# # #",
                "#  # ",
                " ## #");
        put(glyphs, 'R',
                "#### ",
                "#   #",
                "#### ",
                "#  # ",
                "#   #");
        put(glyphs, 'S',
                " ####",
                "#    ",
                " ### ",
                "    #",
                "#### ");
        put(glyphs, 'T',
                "#####",
                "  #  ",
                "  #  ",
                "  #  ",
                "  #  ");
        put(glyphs, 'U',
                "#   #",
                "#   #",
                "#   #",
                "#   #",
                " ### ");
        put(glyphs, 'V',
                "#   #",
                "#   #",
                "#   #",
                " # # ",
                "  #  ");
        put(glyphs, 'W',
                "#   #",
                "#   #",
                "# # #",
                "## ##",
                "#   #");
        put(glyphs, 'X',
                "#   #",
                " # # ",
                "  #  ",
                " # # ",
                "#   #");
        put(glyphs, 'Y',
                "#   #",
                " # # ",
                "  #  ",
                "  #  ",
                "  #  ");
        put(glyphs, 'Z',
                "#####",
                "   # ",
                "  #  ",
                " #   ",
                "#####");
        put(glyphs, '0',
                " ### ",
                "#  ##",
                "# # #",
                "##  #",
                " ### ");
        put(glyphs, '1',
                "  #  ",
                " ##  ",
                "  #  ",
                "  #  ",
                " ### ");
        put(glyphs, '2',
                " ### ",
                "#   #",
                "  ## ",
                " #   ",
                "#####");
        put(glyphs, '3',
                "#### ",
                "    #",
                " ### ",
                "    #",
                "#### ");
        put(glyphs, '4',
                "#  # ",
                "#  # ",
                "#####",
                "   # ",
                "   # ");
        put(glyphs, '5',
                "#####",
                "#    ",
                "#### ",
                "    #",
                "#### ");
        put(glyphs, '6',
                " ### ",
                "#    ",
                "#### ",
                "#   #",
                " ### ");
        put(glyphs, '7',
                "#####",
                "    #",
                "   # ",
                "  #  ",
                "  #  ");
        put(glyphs, '8',
                " ### ",
                "#   #",
                " ### ",
                "#   #",
                " ### ");
        put(glyphs, '9',
                " ### ",
                "#   #",
                " ####",
                "    #",
                " ### ");
        put(glyphs, '-',
                "     ",
                "     ",
                " ### ",
                "     ",
                "     ");
        put(glyphs, '_',
                "     ",
                "     ",
                "     ",
                "     ",
                "#####");
        put(glyphs, '.',
                "     ",
                "     ",
                "     ",
                "     ",
                "  #  ");
        put(glyphs, ' ',
                "   ",
                "   ",
                "   ",
                "   ",
                "   ");

        return Map.copyOf(glyphs);
    }

    private static void put(Map<Character, List<String>> glyphs, char character, String... rows) {
        glyphs.put(character, List.of(rows));
    }
}
