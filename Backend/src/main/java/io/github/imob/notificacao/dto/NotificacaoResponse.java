package io.github.imob.notificacao.dto;

import io.github.imob.notificacao.model.Notificacao;
import io.github.imob.shared.config.Fusos;

import java.time.OffsetDateTime;

public record NotificacaoResponse(Long id, String tipo, String titulo, String conteudo, String recursoTipo,
                                  Long recursoId, OffsetDateTime criadaEm, OffsetDateTime lidaEm) {

    public static NotificacaoResponse de(Notificacao n) {
        return new NotificacaoResponse(n.getId(), n.getTipo(), n.getTitulo(), n.getConteudo(), n.getRecursoTipo(),
                n.getRecursoId(), Fusos.local(n.getCriadaEm()), Fusos.local(n.getLidaEm()));
    }
}
