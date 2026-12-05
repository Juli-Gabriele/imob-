package io.github.imob.proposta.dto;

import io.github.imob.proposta.model.Proposta;
import io.github.imob.proposta.model.StatusProposta;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class PropostaDtos {

    private PropostaDtos() {
    }

    /** Envio. O corretor informa {@code clientId} e registra proposta de origem externa. */
    public record PropostaRequest(
            @NotNull Long propertyId,
            Long clientId,
            @NotNull Proposta.Tipo tipo,
            @NotNull @Positive BigDecimal valor,
            @Size(max = 2000) String condicoes,
            @Size(max = 200) String formaPagamento,
            @Min(1) @Max(30) Integer validadeDias) {
    }

    public record ContrapropostaRequest(
            @NotNull @Positive BigDecimal valor,
            @Size(max = 2000) String condicoes,
            @Size(max = 200) String formaPagamento,
            @Min(1) @Max(30) Integer validadeDias) {
    }

    public record DecisaoRequest(@Size(max = 1000) String justificativa) {
    }

    /**
     * {@code clienteContato} (e-mail e telefone) só aparece para o proprietário depois de
     * aceitar uma proposta do cliente (RN22).
     */
    public record PropostaResponse(Long id, Long imovelId, String imovelTitulo, Long clienteId, String clienteNome,
                                   ClienteContato clienteContato, Long proprietarioId, Long corretorId,
                                   Long propostaOrigemId, Proposta.Autor autor, Proposta.Origem origem,
                                   Proposta.Tipo tipo, BigDecimal valor, String condicoes, String formaPagamento,
                                   OffsetDateTime validade, StatusProposta status, String justificativa,
                                   OffsetDateTime criadaEm, Long version) {
    }

    public record ClienteContato(String email, String telefone) {
    }

    public record HistoricoResponse(StatusProposta de, StatusProposta para, Long autorId, String justificativa,
                                    OffsetDateTime data) {
    }

    /** Detalhe com histórico e a cadeia de contrapropostas (da original à mais recente). */
    public record PropostaDetalheResponse(PropostaResponse proposta, List<HistoricoResponse> historico,
                                          List<PropostaResponse> cadeia) {
    }
}
