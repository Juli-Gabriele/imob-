package io.github.imob.proprietario.dto;

import io.github.imob.proprietario.model.Proprietario;
import io.github.imob.shared.validation.CNPJ;
import io.github.imob.shared.validation.CPF;
import io.github.imob.shared.validation.Telefone;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ProprietarioDtos {

    private ProprietarioDtos() {
    }

    public record PerfilProprietarioRequest(
            @NotNull Proprietario.TipoPessoa tipoPessoa,
            @NotBlank @Size(max = 150) String nomeRazao,
            @CPF String cpf,
            @CNPJ String cnpj,
            @Size(max = 20) @Telefone String telefone,
            @Size(max = 300) String enderecoContato) {
    }

    /** Tipo de pessoa e documento não mudam depois do cadastro. */
    public record EditarProprietarioRequest(
            @NotBlank @Size(max = 150) String nomeRazao,
            @Size(max = 20) @Telefone String telefone,
            @Size(max = 300) String enderecoContato) {
    }

    public record VerificacaoRequest(@NotNull Proprietario.Verificacao verificacao) {
    }

    public record ProprietarioResponse(Proprietario.TipoPessoa tipoPessoa, String nomeRazao, String cpf, String cnpj,
                                       String telefone, String enderecoContato, Proprietario.Verificacao verificacao) {
    }
}
