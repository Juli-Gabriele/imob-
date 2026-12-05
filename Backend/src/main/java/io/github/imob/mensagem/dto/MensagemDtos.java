package io.github.imob.mensagem.dto;

import io.github.imob.mensagem.model.Conversa;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public final class MensagemDtos {

    private MensagemDtos() {
    }

    /** C informa {@code propertyId}; K informa {@code clientId} (e opcionalmente o imóvel). */
    public record IniciarConversaRequest(Long propertyId, Long clientId) {
    }

    public record MensagemRequest(@NotBlank @Size(min = 1, max = 2000) String conteudo) {
    }

    public record ConversaResponse(Long id, Long clienteId, String clienteNome, Long corretorId, String corretorNome,
                                   Long imovelId, String imovelTitulo, Conversa.Status status,
                                   OffsetDateTime ultimaMensagemEm, long naoLidas) {
    }

    /** Conteúdo com HTML escapado na saída. */
    public record MensagemResponse(Long id, Long conversaId, Long remetenteId, String conteudo,
                                   OffsetDateTime enviadaEm, OffsetDateTime lidaEm) {
    }
}
