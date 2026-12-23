package io.github.arthursouto.archwright.engine.domain.model;

import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Texto do banner (BR-006). Vazio significa "sem banner.txt". O valor é guardado já sem espaços nas pontas;
 * letras minúsculas são aceitas e desenhadas como maiúsculas.
 */
public record BannerText(String value) {

    public static final int MAX_LENGTH = 20;

    private static final Pattern ALLOWED = Pattern.compile("[A-Za-z0-9 _.-]*");

    public BannerText {
        if (!isValid(value) || !value.equals(value.strip())) {
            throw new IllegalArgumentException("invalid banner text");
        }
    }

    public static BannerText empty() {
        return new BannerText("");
    }

    /** Aplica o trim e valida; só espaços vira vazio. */
    public static Optional<BannerText> parse(String raw) {
        String stripped = raw == null ? "" : raw.strip();

        return isValid(stripped) ? Optional.of(new BannerText(stripped)) : Optional.empty();
    }

    public boolean isEmpty() {
        return value.isEmpty();
    }

    private static boolean isValid(String candidate) {
        return candidate.length() <= MAX_LENGTH && ALLOWED.matcher(candidate).matches();
    }
}
