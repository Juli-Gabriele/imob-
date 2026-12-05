package io.github.imob.negociacao.event;

import io.github.imob.imovel.model.Finalidade;

/** Eventos de negociação tratados na mesma transação por propostas e visitas (seção 4.9). */
public final class NegociacaoEventos {

    private NegociacaoEventos() {
    }

    /** Concluída: encerra propostas suspensas e cancela visitas futuras daquela finalidade. */
    public record Concluida(Long negociacaoId, Long imovelId, Finalidade finalidade, Long propostaAceitaId) {
    }

    /** Cancelada: reativa as propostas suspensas e encerra a proposta aceita. */
    public record Cancelada(Long negociacaoId, Long imovelId, Finalidade finalidade, Long propostaAceitaId) {
    }
}
