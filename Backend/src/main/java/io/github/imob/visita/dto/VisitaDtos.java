package io.github.imob.visita.dto;

import io.github.imob.imovel.model.Finalidade;
import io.github.imob.visita.model.StatusVisita;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public final class VisitaDtos {

    private VisitaDtos() {
    }

    /**
     * Solicitação. O corretor informa {@code clientId} (cliente vinculado). A finalidade
     * é opcional quando o imóvel só tem uma.
     */
    public record SolicitarVisitaRequest(@NotNull Long propertyId, Long clientId, Finalidade finalidade,
                                         @NotNull OffsetDateTime inicio, @Size(max = 1000) String observacoes) {
    }

    public record ReagendarRequest(@NotNull OffsetDateTime inicio, @Size(max = 500) String motivo) {
    }

    public record CancelarRequest(@NotBlank @Size(max = 500) String motivo) {
    }

    /** {@code realizada=true} conclui com resultado; {@code false} registra não realização com motivo. */
    public record ResultadoRequest(@NotNull Boolean realizada, @NotBlank @Size(max = 1000) String resultado) {
    }

    public record VisitaResponse(Long id, Long imovelId, String imovelTitulo, Long clienteId, String clienteNome,
                                 Long corretorId, String corretorNome, Finalidade finalidade, StatusVisita status,
                                 OffsetDateTime inicioSolicitado, OffsetDateTime inicioConfirmado, int duracaoMin,
                                 Long reagendamentoPor, String observacoes, String motivoCancelamento,
                                 String resultado, Long version) {
    }

    public record HorarioLivre(OffsetDateTime inicio, OffsetDateTime fim) {
    }
}
