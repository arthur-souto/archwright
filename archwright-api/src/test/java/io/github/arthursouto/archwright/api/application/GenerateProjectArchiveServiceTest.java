package io.github.arthursouto.archwright.api.application;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewCommand;
import io.github.arthursouto.archwright.api.application.port.in.ProjectArchive;
import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
import io.github.arthursouto.archwright.api.application.usecase.GenerateProjectArchiveService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class GenerateProjectArchiveServiceTest {

    private final FakeArchiver archiver = new FakeArchiver();
    private final GenerateProjectArchiveService service = new GenerateProjectArchiveService(archiver);

    private static PreviewCommand command(String artifactId) {
        return new PreviewCommand(artifactId, "com.acme", "", "", "HEXAGONAL_LAYERED", List.of(), "4.2.1", "25",
                "NONE", List.of("web"), List.of(), true, "");
    }

    @Test
    @DisplayName("repassa o pedido ao gerador e devolve o nome e os bytes do ZIP")
    void returnsTheArchive() {
        ProjectArchive archive = new ProjectArchive("pedido-api.zip", new byte[] {1, 2, 3});
        archiver.outcome = new ArchiveOutcome.Archived(archive);

        ArchiveOutcome outcome = service.generate(command("pedido-api"));

        assertThat(outcome).isEqualTo(new ArchiveOutcome.Archived(archive));
        assertThat(archiver.received).containsExactly(command("pedido-api"));
    }

    @Test
    @DisplayName("devolve as violações sem alterá-las")
    void returnsTheViolations() {
        List<ProjectViolation> violations = List.of(
                new ProjectViolation("INVALID_ARTIFACT_ID", "artifactId", Map.of()),
                new ProjectViolation("INVALID_GROUP_ID", "groupId", Map.of()));
        archiver.outcome = new ArchiveOutcome.Rejected(violations);

        ArchiveOutcome outcome = service.generate(command("Pedido API"));

        assertThat(outcome).isEqualTo(new ArchiveOutcome.Rejected(violations));
    }

    @Test
    @DisplayName("deixa passar a falha inesperada do gerador")
    void letsAnUnexpectedFailurePass() {
        archiver.failure = new IllegalStateException("falha");

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> service.generate(command("pedido-api")))
                .isSameAs(archiver.failure);
    }

    private static final class FakeArchiver implements ProjectArchiver {

        private final List<PreviewCommand> received = new ArrayList<>();
        private ArchiveOutcome outcome;
        private RuntimeException failure;

        @Override
        public ArchiveOutcome archive(PreviewCommand command) {
            received.add(command);

            if (failure != null) {
                throw failure;
            }

            return outcome;
        }
    }
}
