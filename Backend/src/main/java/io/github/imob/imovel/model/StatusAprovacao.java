package io.github.imob.imovel.model;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/** Eixo de aprovação do imóvel (seção 5.1). Transições fora da tabela são recusadas. */
public enum StatusAprovacao {
    RASCUNHO,
    PENDENTE,
    APROVADO,
    REJEITADO,
    RETIRADO;

    private static final Map<StatusAprovacao, Set<StatusAprovacao>> TRANSICOES = Map.of(
            RASCUNHO, EnumSet.of(PENDENTE),
            PENDENTE, EnumSet.of(APROVADO, REJEITADO),
            REJEITADO, EnumSet.of(PENDENTE),
            APROVADO, EnumSet.of(PENDENTE, RETIRADO),
            RETIRADO, EnumSet.of(PENDENTE));

    public boolean podeIrPara(StatusAprovacao destino) {
        return TRANSICOES.getOrDefault(this, Set.of()).contains(destino);
    }
}
