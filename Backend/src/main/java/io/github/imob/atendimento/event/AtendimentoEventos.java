package io.github.imob.atendimento.event;

public final class AtendimentoEventos {

    private AtendimentoEventos() {
    }

    /**
     * O atendimento ganhou (ou trocou de) corretor. Conversas do atendimento passam a
     * ser desse corretor, que vê o histórico completo (seção 4.6).
     */
    public record CorretorAtribuido(Long atendimentoId, Long corretorId) {
    }
}
