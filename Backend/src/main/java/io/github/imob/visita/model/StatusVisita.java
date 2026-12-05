package io.github.imob.visita.model;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/** Máquina de estado da visita (seção 5.2). CONCLUIDA, CANCELADA e NAO_REALIZADA são finais. */
public enum StatusVisita {
    SOLICITADA,
    CONFIRMADA,
    REAGENDAMENTO_SOLICITADO,
    CANCELADA,
    CONCLUIDA,
    NAO_REALIZADA;

    public static final Set<StatusVisita> ATIVAS = EnumSet.of(SOLICITADA, CONFIRMADA, REAGENDAMENTO_SOLICITADO);

    private static final Map<StatusVisita, Set<StatusVisita>> TRANSICOES = Map.of(
            SOLICITADA, EnumSet.of(CONFIRMADA, REAGENDAMENTO_SOLICITADO, CANCELADA),
            CONFIRMADA, EnumSet.of(REAGENDAMENTO_SOLICITADO, CANCELADA, CONCLUIDA, NAO_REALIZADA),
            REAGENDAMENTO_SOLICITADO, EnumSet.of(CONFIRMADA, CANCELADA));

    public boolean podeIrPara(StatusVisita destino) {
        return TRANSICOES.getOrDefault(this, Set.of()).contains(destino);
    }
}
