package io.github.arthursouto.archwright.api.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class OpenApiConfiguration {

    @Bean
    OpenAPI archwrightOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Archwright API")
                .description("Pré-visualização de projetos Spring Boot com arquitetura hexagonal e fitness functions.")
                .version("0.1.0"));
    }
}
