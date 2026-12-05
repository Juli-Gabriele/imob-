package io.github.imob.usuario.dto;

import io.github.imob.cliente.dto.ClienteDtos.ClienteResponse;
import io.github.imob.cliente.dto.ClienteDtos.PerfilClienteRequest;
import io.github.imob.corretor.dto.CorretorDtos.CorretorResponse;
import io.github.imob.corretor.dto.CorretorDtos.EditarCorretorRequest;
import io.github.imob.corretor.dto.CorretorDtos.PerfilCorretorRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.EditarProprietarioRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.PerfilProprietarioRequest;
import io.github.imob.proprietario.dto.ProprietarioDtos.ProprietarioResponse;
import io.github.imob.shared.validation.Senha;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.Set;

/** Os dados de cada perfil ficam nos módulos cliente, proprietario e corretor. */
public final class UsuarioDtos {

    private UsuarioDtos() {
    }

    /** Edição dos dados permitidos do próprio perfil. Blocos ausentes não mudam. */
    public record EditarContaRequest(
            @Size(max = 120) String nome,
            @Valid PerfilClienteRequest cliente,
            @Valid EditarProprietarioRequest proprietario,
            @Valid EditarCorretorRequest corretor) {
    }

    public record TrocarEmailRequest(@NotBlank @Email @Size(max = 254) String novoEmail, @NotBlank String senhaAtual) {
    }

    public record TrocarSenhaRequest(@NotBlank String senhaAtual, @NotBlank @Senha String novaSenha) {
    }

    public record AtivarPapelRequest(
            @NotNull Papel papel,
            @Valid PerfilClienteRequest cliente,
            @Valid PerfilProprietarioRequest proprietario) {
    }

    /** Criação de corretor ou admin pelo admin (seção 2.1). */
    public record CriarUsuarioAdminRequest(
            @NotNull Papel papel,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Senha String senha,
            @Size(max = 120) String nome,
            @Valid PerfilCorretorRequest corretor) {
    }

    public record EditarUsuarioAdminRequest(
            @Size(max = 120) String nome,
            @Valid PerfilCorretorRequest corretor) {
    }

    public record MudarStatusRequest(@NotNull StatusConta status, @Size(max = 500) String motivo) {
    }

    public record DefinirPapeisRequest(@NotNull @Size(min = 1) Set<Papel> papeis) {
    }

    public record ContaResponse(Long id, String email, String nome, StatusConta status, Set<Papel> papeis,
                                ClienteResponse cliente, ProprietarioResponse proprietario,
                                CorretorResponse corretor, OffsetDateTime criadoEm) {
    }

    /** Linha das listagens administrativas: CPF mascarado (RNF03). */
    public record UsuarioResumoResponse(Long id, String email, String nome, StatusConta status, Set<Papel> papeis,
                                        String cpfMascarado, OffsetDateTime criadoEm) {
    }
}
