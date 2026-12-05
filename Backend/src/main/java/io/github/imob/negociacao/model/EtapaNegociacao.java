package io.github.imob.negociacao.model;

/**
 * Etapas da negociação, em ordem (seção 5.4). O corretor responsável avança uma ou mais
 * etapas ou volta uma, sempre com observação.
 */
public enum EtapaNegociacao {
    APRESENTACAO_IMOVEIS,
    VISITA,
    PROPOSTA,
    NEGOCIACAO_CONDICOES,
    DOCUMENTACAO;

    public boolean podeIrPara(EtapaNegociacao destino) {
        int diferenca = destino.ordinal() - ordinal();
        return diferenca >= 1 || diferenca == -1;
    }
}
