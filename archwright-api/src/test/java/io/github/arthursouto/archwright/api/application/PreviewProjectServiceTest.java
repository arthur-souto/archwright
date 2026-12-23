package io.github.arthursouto.archwright.api.application;

import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;
import io.github.arthursouto.archwright.api.application.port.in.ProjectPreview;
import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;
import io.github.arthursouto.archwright.api.application.port.out.ProjectGenerator;
import io.github.arthursouto.archwright.api.application.usecase.PreviewProjectService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class PreviewProjectServiceTest {

    private final FakeGenerator generator = new FakeGenerator();
    private final PreviewProjectService service = new PreviewProjectService(generator);

    private static PreviewCommand command(String artifactId) {
        return new PreviewCommand(artifactId, "com.acme", "", "", "HEXAGONAL_LAYERED", List.of(), "4.2.1", "25",
                "NONE", List.of("web"), List.of(), true, "");
    }

    @Test
    @DisplayName("repassa o pedido ao gerador e devolve o projeto que ele montou")
    void returnsTheGeneratedPreview() {
        ProjectPreview preview = new ProjectPreview(List.of(), List.of(), List.of(), List.of(), "banner", false);
        generator.outcome = new PreviewOutcome.Generated(preview);

        PreviewOutcome outcome = service.preview(command("pedido-api"));

        assertThat(outcome).isEqualTo(new PreviewOutcome.Generated(preview));
        assertThat(generator.received).containsExactly(command("pedido-api"));
    }

    @Test
    @DisplayName("devolve as violações do gerador sem alterá-las")
    void returnsTheRejection() {
        List<ProjectViolation> violations = List.of(
                new ProjectViolation("INVALID_ARTIFACT_ID", "artifactId", Map.of()),
                new ProjectViolation("INVALID_GROUP_ID", "groupId", Map.of("value", "x")));
        generator.outcome = new PreviewOutcome.Rejected(violations);

        assertThat(service.preview(command("X"))).isEqualTo(new PreviewOutcome.Rejected(violations));
    }

    @Test
    @DisplayName("o comando guarda cópias imutáveis das listas")
    void commandKeepsImmutableCopies() {
        List<String> modules = new ArrayList<>(List.of("pedidos"));
        PreviewCommand command = new PreviewCommand("a", "b", "", "", "HEXAGONAL_MODULAR", modules, "4.2.1", "25", "NONE",
                List.of(), List.of(), true, "");

        modules.add("pagamentos");

        assertThat(command.modules()).containsExactly("pedidos");
    }

    private static final class FakeGenerator implements ProjectGenerator {

        private final List<PreviewCommand> received = new ArrayList<>();
        private PreviewOutcome outcome;

        @Override
        public PreviewOutcome preview(PreviewCommand command) {
            received.add(command);
            return outcome;
        }
    }
}
