package io.github.arthursouto.archwright.engine.domain.model;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

public final class TestProfiles {

    private static final LocalDate LEGACY_END = LocalDate.of(2000, 1, 1);
    private static final LocalDate SUPPORTED_END = LocalDate.of(2999, 12, 31);

    private TestProfiles() {
    }

    public static BootProfile simple(String line, int javaMin, int javaMaxTested, boolean legacy, String... dependencyIds) {
        Map<DependencyId, List<MavenCoordinate>> artifacts = Arrays.stream(dependencyIds)
                .map(DependencyId::new)
                .collect(Collectors.toMap(Function.identity(), id -> List.of()));

        return new BootProfile(
                line, javaMin, javaMaxTested, legacy ? LEGACY_END : SUPPORTED_END,
                PersistenceNamespace.JAKARTA, TestStrategy.SINGLE_STARTER,
                artifacts, Map.of(), Map.of());
    }
}
