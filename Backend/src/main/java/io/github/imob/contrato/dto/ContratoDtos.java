package io.github.imob.contrato.dto;

import io.github.imob.contrato.model.ParteContrato;
import io.github.imob.contrato.model.StatusAnalise;
import io.github.imob.contrato.model.StatusContrato;
import io.github.imob.contrato.model.TipoAnalise;
import io.github.imob.negociacao.model.EtapaNegociacao;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.proposta.model.Proposta;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class ContratoDtos {

    private ContratoDtos() {
    }

    public record AnaliseRequest(@NotNull StatusAnalise status, @Size(max = 1000) String observacao) {
    }

    public record EmitirContratoRequest(@NotNull @Positive BigDecimal valor, LocalDate dataInicio,
                                        @Min(1) @Max(360) Integer prazoMeses, @Size(max = 4000) String clausulas) {
    }

    public record AssinarRequest(@NotNull ParteContrato parte) {
    }

    public record CancelarContratoRequest(@NotBlank @Size(max = 1000) String motivo) {
    }

    public record AnaliseResponse(TipoAnalise tipo, String descricao, StatusAnalise status, String observacao,
                                  Long analisadoPor, OffsetDateTime analisadoEm) {
    }

    public record AssinaturaResponse(ParteContrato parte, String nome, OffsetDateTime assinadoEm) {
    }

    public record ContratoResponse(Long id, StatusContrato status, BigDecimal valor, LocalDate dataInicio,
                                   Integer prazoMeses, String clausulas, OffsetDateTime emitidoEm,
                                   List<AssinaturaResponse> assinaturas, OffsetDateTime assinadoEm,
                                   String motivoCancelamento) {
    }

    public record NegociacaoResumo(Long id, Long imovelId, String imovelTitulo, Proposta.Tipo tipo,
                                   EtapaNegociacao etapa, StatusNegociacao status, Long clienteId, String clienteNome,
                                   Long proprietarioId, String proprietarioNome, Long corretorId, String corretorNome,
                                   BigDecimal valorProposta) {
    }

    /** Tudo o que falta para fechar o negócio: análises e contrato. */
    public record DossieResponse(NegociacaoResumo negociacao, List<AnaliseResponse> analises, int analisesAprovadas,
                                 ContratoResponse contrato, boolean podeEmitir) {
    }
}
