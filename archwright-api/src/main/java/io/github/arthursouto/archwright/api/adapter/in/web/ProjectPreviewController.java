package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.PreviewOutcome;
import io.github.arthursouto.archwright.api.application.port.in.PreviewProjectUseCase;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class ProjectPreviewController implements ProjectPreviewApi {

    private final PreviewProjectUseCase useCase;

    ProjectPreviewController(PreviewProjectUseCase useCase) {
        this.useCase = useCase;
    }

    @Override
    public PreviewResponse preview(PreviewRequest request) {
        return switch (useCase.preview(request.toCommand())) {
            case PreviewOutcome.Generated generated -> PreviewResponse.from(generated.preview());
            case PreviewOutcome.Rejected rejected -> throw new ProjectRejectedException(rejected.violations());
        };
    }
}
