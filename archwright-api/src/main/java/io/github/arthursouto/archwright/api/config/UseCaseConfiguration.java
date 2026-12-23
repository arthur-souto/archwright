package io.github.arthursouto.archwright.api.config;

import io.github.arthursouto.archwright.api.application.port.in.GenerateProjectArchiveUseCase;
import io.github.arthursouto.archwright.api.application.port.in.PreviewProjectUseCase;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
import io.github.arthursouto.archwright.api.application.port.out.ProjectGenerator;
import io.github.arthursouto.archwright.api.application.usecase.GenerateProjectArchiveService;
import io.github.arthursouto.archwright.api.application.usecase.PreviewProjectService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class UseCaseConfiguration {

    @Bean
    PreviewProjectUseCase previewProjectUseCase(ProjectGenerator generator) {
        return new PreviewProjectService(generator);
    }

    @Bean
    GenerateProjectArchiveUseCase generateProjectArchiveUseCase(ProjectArchiver archiver) {
        return new GenerateProjectArchiveService(archiver);
    }
}
