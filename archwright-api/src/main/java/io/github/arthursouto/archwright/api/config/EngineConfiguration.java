package io.github.arthursouto.archwright.api.config;

import io.github.arthursouto.archwright.api.adapter.out.engine.EngineProjectArchiver;
import io.github.arthursouto.archwright.api.adapter.out.engine.EngineProjectGenerator;
import io.github.arthursouto.archwright.api.application.port.out.ProjectArchiver;
import io.github.arthursouto.archwright.api.application.port.out.ProjectGenerator;
import io.github.arthursouto.archwright.engine.config.ArchwrightEngine;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;

@Configuration(proxyBeanMethods = false)
class EngineConfiguration {

    @Bean
    ArchwrightEngine archwrightEngine() {
        try {
            return ArchwrightEngine.builder()
                    .offline(true)
                    .cacheDirectory(Files.createTempDirectory("archwright-cache"))
                    .build();
        } catch (IOException failure) {
            throw new UncheckedIOException(failure);
        }
    }

    @Bean
    ProjectGenerator projectGenerator(ArchwrightEngine engine) {
        return new EngineProjectGenerator(engine.previewProject());
    }

    @Bean
    ProjectArchiver projectArchiver(ArchwrightEngine engine) {
        try {
            return new EngineProjectArchiver(engine.generateProject(), Files.createTempDirectory("archwright-work"));
        } catch (IOException failure) {
            throw new UncheckedIOException(failure);
        }
    }
}
