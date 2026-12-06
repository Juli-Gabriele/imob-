package io.github.imob.corretor.dto;

import io.github.imob.shared.validation.CPF;
import io.github.imob.shared.web.ContatoWhatsapp;
import io.github.imob.shared.validation.Telefone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CorretorDtos {

    private CorretorDtos() {
    }

    /** Cadastro e edição pelo admin: CPF e CRECI são obrigatórios. */
    public record PerfilCorretorRequest(
            @NotBlank @Size(max = 120) String nome,
            @NotBlank @CPF String cpf,
            @Size(max = 20) @Telefone String telefone,
            @NotBlank @Size(max = 20) String creci,
            @NotBlank @Pattern(regexp = "[A-Z]{2}") String creciUf) {
    }

    /** O corretor edita só telefone e disponibilidade; CPF e CRECI são do admin. */
    public record EditarCorretorRequest(@Size(max = 20) @Telefone String telefone, Boolean disponivel) {
    }

    public record CorretorResponse(String nome, String cpf, String telefone, String creci, String creciUf,
                                   boolean disponivel) {
    }

    /** Corretor com o link de WhatsApp, para o cliente escolher com quem falar. */
    public record CorretorContatoResponse(Long id, String nome, String creci, String creciUf,
                                          ContatoWhatsapp whatsapp) {
    }
}
