package io.github.imob.notificacao.event;

/**
 * Evento de domínio que vira uma notificação interna depois do commit (seção 4.10).
 * Publicado pelos services com {@code ApplicationEventPublisher}.
 */
public record NotificacaoEvento(Long destinatarioId, String tipo, String titulo, String conteudo,
                                String recursoTipo, Long recursoId) {
}
