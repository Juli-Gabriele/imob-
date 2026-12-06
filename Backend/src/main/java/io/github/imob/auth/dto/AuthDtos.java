package io.github.imob.auth.dto;

import io.github.imob.cliente.dto.ClienteDtos.PerfilClienteRequest;
import io.github.imob.corretor.dto.CorretorDtos.PerfilCorretorRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.PerfilProprietarioRequest;
import io.github.imob.shared.validation.Senha;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.model.Papel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    /** Auto-cadastro como cliente, proprietário ou corretor (campo {@code papel}). */
    public record RegistroRequest(
            @NotNull Papel papel,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Senha String senha,
            @AssertTrue(message = "É obrigatório aceitar os termos e a política de privacidade") boolean aceiteTermos,
            @Valid PerfilClienteRequest cliente,
            @Valid PerfilProprietarioRequest proprietario,
            @Valid PerfilCorretorRequest corretor) {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String senha) {
    }

    public record TokenResponse(String accessToken, String tokenType, long expiresIn, ContaResponse conta) {
    }

    public record EsqueciSenhaRequest(@NotBlank @Email String email) {
    }

    public record RedefinirSenhaRequest(@NotBlank String token, @NotBlank @Senha String novaSenha) {
    }

    public record AtivarContaRequest(
            @NotBlank String token,
            @NotBlank @Senha String senha,
            @AssertTrue(message = "É obrigatório aceitar os termos e a política de privacidade") boolean aceiteTermos) {
    }
}
