package io.github.imob.proposta.model;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Máquina de estado da proposta (seção 5.3). ACEITA nunca volta a EM_ANALISE.
 * Finais: REJEITADA, RETIRADA, EXPIRADA, CONTRAPROPOSTA, ENCERRADA.
 */
public enum StatusProposta {
    ENVIADA,
    EM_ANALISE,
    ACEITA,
    REJEITADA,
    CONTRAPROPOSTA,
    RETIRADA,
    EXPIRADA,
    SUSPENSA,
    ENCERRADA;

    /** "Em andamento": conta para o limite de 1 por cliente, imóvel e tipo (RN14). */
    public static final Set<StatusProposta> EM_ANDAMENTO = EnumSet.of(ENVIADA, EM_ANALISE, SUSPENSA);

    /** Abertas a decisão ou expiração. */
    public static final Set<StatusProposta> ABERTAS = EnumSet.of(ENVIADA, EM_ANALISE);

    private static final Map<StatusProposta, Set<StatusProposta>> TRANSICOES = Map.of(
            ENVIADA, EnumSet.of(EM_ANALISE, RETIRADA, EXPIRADA, SUSPENSA),
            EM_ANALISE, EnumSet.of(ACEITA, REJEITADA, CONTRAPROPOSTA, RETIRADA, EXPIRADA, SUSPENSA),
            SUSPENSA, EnumSet.of(EM_ANALISE, ENCERRADA),
            ACEITA, EnumSet.of(ENCERRADA));

    public boolean podeIrPara(StatusProposta destino) {
        return TRANSICOES.getOrDefault(this, Set.of()).contains(destino);
    }
}
