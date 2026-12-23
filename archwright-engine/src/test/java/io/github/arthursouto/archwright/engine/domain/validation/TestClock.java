package io.github.arthursouto.archwright.engine.domain.validation;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;

/** Relógio fixo dos testes: nenhum teste depende da data real (BR-024). */
public final class TestClock {

    public static final LocalDate TODAY = LocalDate.of(2026, 12, 23);

    private TestClock() {
    }

    public static Clock fixed() {
        return at(TODAY);
    }

    public static Clock at(LocalDate day) {
        return Clock.fixed(day.atTime(12, 0).toInstant(ZoneOffset.UTC), ZoneOffset.UTC);
    }
}
