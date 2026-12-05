package io.github.imob.imovel.event;

import io.github.imob.imovel.model.Finalidade;

/** Eventos de imóvel tratados por outros módulos dentro da mesma transação. */
public final class ImovelEventos {

    private ImovelEventos() {
    }

    /**
     * Imóvel retirado de publicação, que voltou para análise ou com uma finalidade fechada fora
     * da plataforma: cancela visitas futuras e expira propostas abertas (seção 5.1).
     * {@code finalidade} nula afeta as duas finalidades.
     */
    public record ImovelSaiuDePublicacao(Long imovelId, Long autorId, String motivo, Finalidade finalidade) {
    }
}
