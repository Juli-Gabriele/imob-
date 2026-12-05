package io.github.imob.usuario.event;

/** Eventos de conta tratados por outros módulos (efeitos colaterais por eventos, seção 10.2). */
public final class ContaEventos {

    private ContaEventos() {
    }

    /**
     * Publicado antes de anonimizar, dentro da transação. Um ouvinte pode lançar exceção
     * para impedir a exclusão (ex.: negociação em andamento, RN28).
     */
    public record AnonimizacaoSolicitada(Long usuarioId) {
    }

    /** Publicado depois de anonimizar, ainda na transação: apaga favoritos e preferências. */
    public record ContaAnonimizada(Long usuarioId) {
    }

    /** Conta desativada, bloqueada ou com senha redefinida: as sessões devem ser revogadas. */
    public record SessoesRevogadas(Long usuarioId) {
    }
}
