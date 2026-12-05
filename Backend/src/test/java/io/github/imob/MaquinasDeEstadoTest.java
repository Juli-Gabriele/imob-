package io.github.imob;

import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.negociacao.model.EtapaNegociacao;
import io.github.imob.proposta.model.StatusProposta;
import io.github.imob.visita.model.StatusVisita;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Transições da seção 5: o que está na tabela é aceito, o resto é recusado. */
class MaquinasDeEstadoTest {

    @Test
    @DisplayName("Aprovação do imóvel (5.1)")
    void aprovacao() {
        assertThat(StatusAprovacao.RASCUNHO.podeIrPara(StatusAprovacao.PENDENTE)).isTrue();
        assertThat(StatusAprovacao.PENDENTE.podeIrPara(StatusAprovacao.APROVADO)).isTrue();
        assertThat(StatusAprovacao.PENDENTE.podeIrPara(StatusAprovacao.REJEITADO)).isTrue();
        assertThat(StatusAprovacao.REJEITADO.podeIrPara(StatusAprovacao.PENDENTE)).isTrue();
        assertThat(StatusAprovacao.APROVADO.podeIrPara(StatusAprovacao.PENDENTE)).isTrue();
        assertThat(StatusAprovacao.APROVADO.podeIrPara(StatusAprovacao.RETIRADO)).isTrue();
        assertThat(StatusAprovacao.RETIRADO.podeIrPara(StatusAprovacao.PENDENTE)).isTrue();

        assertThat(StatusAprovacao.RASCUNHO.podeIrPara(StatusAprovacao.APROVADO)).isFalse();
        assertThat(StatusAprovacao.RETIRADO.podeIrPara(StatusAprovacao.APROVADO)).isFalse();
        assertThat(StatusAprovacao.REJEITADO.podeIrPara(StatusAprovacao.APROVADO)).isFalse();
    }

    @Test
    @DisplayName("Disponibilidade por finalidade (5.1)")
    void disponibilidade() {
        assertThat(StatusDisponibilidade.DISPONIVEL.podeIrPara(StatusDisponibilidade.EM_NEGOCIACAO)).isTrue();
        assertThat(StatusDisponibilidade.EM_NEGOCIACAO.podeIrPara(StatusDisponibilidade.VENDIDO)).isTrue();
        assertThat(StatusDisponibilidade.EM_NEGOCIACAO.podeIrPara(StatusDisponibilidade.DISPONIVEL)).isTrue();
        assertThat(StatusDisponibilidade.ALUGADO.podeIrPara(StatusDisponibilidade.DISPONIVEL)).isTrue();

        assertThat(StatusDisponibilidade.VENDIDO.podeIrPara(StatusDisponibilidade.DISPONIVEL)).isFalse();
        assertThat(StatusDisponibilidade.DISPONIVEL.podeIrPara(StatusDisponibilidade.VENDIDO)).isFalse();
        assertThat(StatusDisponibilidade.INDISPONIVEL.podeIrPara(StatusDisponibilidade.EM_NEGOCIACAO)).isFalse();
    }

    @Test
    @DisplayName("Visita (5.2)")
    void visita() {
        assertThat(StatusVisita.SOLICITADA.podeIrPara(StatusVisita.CONFIRMADA)).isTrue();
        assertThat(StatusVisita.CONFIRMADA.podeIrPara(StatusVisita.REAGENDAMENTO_SOLICITADO)).isTrue();
        assertThat(StatusVisita.REAGENDAMENTO_SOLICITADO.podeIrPara(StatusVisita.CONFIRMADA)).isTrue();
        assertThat(StatusVisita.CONFIRMADA.podeIrPara(StatusVisita.CONCLUIDA)).isTrue();
        assertThat(StatusVisita.CONFIRMADA.podeIrPara(StatusVisita.NAO_REALIZADA)).isTrue();
        assertThat(StatusVisita.SOLICITADA.podeIrPara(StatusVisita.CONCLUIDA)).isFalse();
    }

    @ParameterizedTest
    @EnumSource(value = StatusVisita.class, names = {"CONCLUIDA", "CANCELADA", "NAO_REALIZADA"})
    @DisplayName("Visita: estados finais não saem")
    void visitaFinais(StatusVisita finalizado) {
        for (StatusVisita destino : StatusVisita.values()) {
            assertThat(finalizado.podeIrPara(destino)).isFalse();
        }
    }

    @Test
    @DisplayName("Proposta (5.3): ACEITA nunca volta a EM_ANALISE")
    void proposta() {
        assertThat(StatusProposta.ENVIADA.podeIrPara(StatusProposta.EM_ANALISE)).isTrue();
        assertThat(StatusProposta.EM_ANALISE.podeIrPara(StatusProposta.ACEITA)).isTrue();
        assertThat(StatusProposta.EM_ANALISE.podeIrPara(StatusProposta.CONTRAPROPOSTA)).isTrue();
        assertThat(StatusProposta.SUSPENSA.podeIrPara(StatusProposta.EM_ANALISE)).isTrue();
        assertThat(StatusProposta.ACEITA.podeIrPara(StatusProposta.ENCERRADA)).isTrue();

        assertThat(StatusProposta.ACEITA.podeIrPara(StatusProposta.EM_ANALISE)).isFalse();
        assertThat(StatusProposta.ACEITA.podeIrPara(StatusProposta.ACEITA)).isFalse();
        assertThat(StatusProposta.ENVIADA.podeIrPara(StatusProposta.ACEITA)).isFalse();
    }

    @ParameterizedTest
    @EnumSource(value = StatusProposta.class, names = {"REJEITADA", "RETIRADA", "EXPIRADA", "CONTRAPROPOSTA", "ENCERRADA"})
    @DisplayName("Proposta: estados finais não saem")
    void propostaFinais(StatusProposta finalizado) {
        for (StatusProposta destino : StatusProposta.values()) {
            assertThat(finalizado.podeIrPara(destino)).isFalse();
        }
    }

    @Test
    @DisplayName("Etapas da negociação (5.4): avança uma ou mais, volta só uma")
    void etapas() {
        assertThat(EtapaNegociacao.APRESENTACAO_IMOVEIS.podeIrPara(EtapaNegociacao.DOCUMENTACAO)).isTrue();
        assertThat(EtapaNegociacao.PROPOSTA.podeIrPara(EtapaNegociacao.VISITA)).isTrue();
        assertThat(EtapaNegociacao.DOCUMENTACAO.podeIrPara(EtapaNegociacao.PROPOSTA)).isFalse();
        assertThat(EtapaNegociacao.VISITA.podeIrPara(EtapaNegociacao.VISITA)).isFalse();
    }
}
