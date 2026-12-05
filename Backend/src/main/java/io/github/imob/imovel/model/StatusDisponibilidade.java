package io.github.imob.imovel.model;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/** Disponibilidade de uma finalidade do imóvel (seção 5.1). */
public enum StatusDisponibilidade {
    DISPONIVEL,
    EM_NEGOCIACAO,
    VENDIDO,
    ALUGADO,
    INDISPONIVEL;

    private static final Map<StatusDisponibilidade, Set<StatusDisponibilidade>> TRANSICOES = Map.of(
            DISPONIVEL, EnumSet.of(EM_NEGOCIACAO, INDISPONIVEL),
            EM_NEGOCIACAO, EnumSet.of(DISPONIVEL, VENDIDO, ALUGADO),
            INDISPONIVEL, EnumSet.of(DISPONIVEL),
            ALUGADO, EnumSet.of(DISPONIVEL));

    public boolean podeIrPara(StatusDisponibilidade destino) {
        return TRANSICOES.getOrDefault(this, Set.of()).contains(destino);
    }
}
