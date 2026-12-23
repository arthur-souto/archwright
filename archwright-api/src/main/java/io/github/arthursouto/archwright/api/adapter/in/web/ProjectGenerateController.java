package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.ArchiveOutcome;
import io.github.arthursouto.archwright.api.application.port.in.GenerateProjectArchiveUseCase;
import io.github.arthursouto.archwright.api.application.port.in.ProjectArchive;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class ProjectGenerateController implements ProjectGenerateApi {

    private final GenerateProjectArchiveUseCase useCase;

    ProjectGenerateController(GenerateProjectArchiveUseCase useCase) {
        this.useCase = useCase;
    }

    @Override
    public ResponseEntity<byte[]> generate(PreviewRequest request) {
        return switch (useCase.generate(request.toCommand())) {
            case ArchiveOutcome.Archived archived -> download(archived.archive());
            case ArchiveOutcome.Rejected rejected -> throw new ProjectRejectedException(rejected.violations());
        };
    }

    private static ResponseEntity<byte[]> download(ProjectArchive archive) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(ZIP))
                .contentLength(archive.content().length)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(archive.fileName()).build().toString())
                .body(archive.content());
    }
}
