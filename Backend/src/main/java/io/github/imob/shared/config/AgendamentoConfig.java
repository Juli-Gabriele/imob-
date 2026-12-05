package io.github.imob.shared.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Liga os jobs agendados (expiração de propostas, limpeza de notificações). Desligado nos testes. */
@Configuration
@EnableScheduling
@Profile("!test")
public class AgendamentoConfig {
}
