package io.github.imob.shared.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Documentação OpenAPI com o esquema de autenticação Bearer (RNF10). */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI imobOpenApi() {
        return new OpenAPI()
                .info(new Info().title("Imob+ API").version("v1")
                        .description("API REST da plataforma Imob+. Erros no formato ProblemDetail com campo code."))
                .components(new Components().addSecuritySchemes("bearer",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer"));
    }
}
