package io.github.imob.contrato.model;

import io.github.imob.proposta.model.Proposta;

import java.util.Arrays;
import java.util.List;

/** Documentos que o corretor analisa antes de emitir o contrato, por tipo de negócio. */
public enum TipoAnalise {
    DOCUMENTOS_PESSOAIS("Documentos pessoais do cliente (RG/CPF)", true, true),
    COMPROVANTE_RENDA("Comprovante de renda", true, true),
    ANALISE_CREDITO("Análise de crédito / financiamento", true, false),
    ANALISE_CADASTRAL("Análise cadastral do locatário", false, true),
    GARANTIA_LOCATICIA("Garantia locatícia (fiador, seguro ou caução)", false, true),
    MATRICULA_IMOVEL("Matrícula atualizada do imóvel", true, true),
    CERTIDOES_NEGATIVAS("Certidões negativas do imóvel e do vendedor", true, false),
    DOCUMENTOS_PROPRIETARIO("Documentos do proprietário", true, true);

    private final String descricao;
    private final boolean compra;
    private final boolean aluguel;

    TipoAnalise(String descricao, boolean compra, boolean aluguel) {
        this.descricao = descricao;
        this.compra = compra;
        this.aluguel = aluguel;
    }

    public String descricao() {
        return descricao;
    }

    public boolean aplicavel(Proposta.Tipo tipo) {
        return tipo == Proposta.Tipo.COMPRA ? compra : aluguel;
    }

    public static List<TipoAnalise> para(Proposta.Tipo tipo) {
        return Arrays.stream(values()).filter(t -> t.aplicavel(tipo)).toList();
    }
}
