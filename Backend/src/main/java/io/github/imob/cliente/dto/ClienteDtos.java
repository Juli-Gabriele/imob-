package io.github.imob.cliente.dto;

import io.github.imob.shared.validation.CPF;
import io.github.imob.shared.validation.Telefone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public final class ClienteDtos {

    private ClienteDtos() {
    }

    /** Dados do perfil no cadastro, na ativação do papel e na edição. */
    public record PerfilClienteRequest(
            @NotBlank @Size(max = 120) String nome,
            @CPF String cpf,
            @Size(max = 20) @Telefone String telefone,
            @Past LocalDate dataNascimento,
            @Size(max = 500) String fotoUrl) {
    }

    public record ClienteResponse(String nome, String cpf, String telefone, LocalDate dataNascimento, String fotoUrl) {
    }
}
