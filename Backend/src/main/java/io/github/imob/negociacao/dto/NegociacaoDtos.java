package io.github.imob.negociacao.dto;

import io.github.imob.negociacao.model.EtapaNegociacao;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.proposta.model.Proposta;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class NegociacaoDtos {

    private NegociacaoDtos() {
    }

    /** Criação manual pelo corretor a partir de um atendimento. */
    public record CriarNegociacaoRequest(@NotNull Long atendimentoId, @NotNull Long propertyId,
                                         @NotNull Proposta.Tipo tipo, @Size(max = 2000) String observacao) {
    }

    public record EtapaRequest(@NotNull EtapaNegociacao etapa, @NotBlank @Size(max = 2000) String observacao) {
    }

    public record NotaRequest(@NotBlank @Size(max = 2000) String observacao) {
    }

    public record ConcluirRequest(@NotNull @Positive BigDecimal valorFinal, @Size(max = 2000) String observacao) {
    }

    public record CancelarRequest(@NotBlank @Size(max = 2000) String motivo) {
    }

    public record NegociacaoResponse(Long id, Long imovelId, String imovelTitulo, Long clienteId, String clienteNome,
                                     Long proprietarioId, String proprietarioNome, Long corretorId, String corretorNome,
                                     Long propostaId, Proposta.Tipo tipo, EtapaNegociacao etapa,
                                     StatusNegociacao status, BigDecimal valorFinal, OffsetDateTime inicio,
                                     OffsetDateTime conclusao, Long version) {
    }

    public record HistoricoResponse(Long autorId, EtapaNegociacao etapaDe, EtapaNegociacao etapaPara,
                                    StatusNegociacao statusDe, StatusNegociacao statusPara, String observacao,
                                    boolean interna, OffsetDateTime data) {
    }

    public record NegociacaoDetalheResponse(NegociacaoResponse negociacao, List<HistoricoResponse> historico) {
    }
}
