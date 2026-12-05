package io.github.imob.atendimento.dto;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.shared.validation.CPF;
import io.github.imob.shared.validation.Telefone;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public final class AtendimentoDtos {

    private AtendimentoDtos() {
    }

    /** Lead: cliente sem conta cadastrado pelo corretor (seção 2.2). */
    public record LeadRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 120) String nome,
            @CPF String cpf,
            @Size(max = 20) @Telefone String telefone,
            @Past LocalDate dataNascimento,
            @Size(max = 2000) String observacoes) {
    }

    /** Dados do cliente que o corretor vinculado pode atualizar. */
    public record ClienteAtendidoRequest(
            @NotBlank @Size(max = 120) String nome,
            @Size(max = 20) @Telefone String telefone,
            @Past LocalDate dataNascimento) {
    }

    public record ClienteAtendidoResponse(Long id, String nome, String email, String cpf, String telefone,
                                          LocalDate dataNascimento, boolean contaAtiva) {
    }

    public record AtendimentoResponse(Long id, Long corretorId, String corretorNome, Long clienteId, String clienteNome,
                                      Atendimento.Status status, Atendimento.Origem origem, OffsetDateTime inicio,
                                      OffsetDateTime fim, String observacoes) {
    }

    public record AtualizarAtendimentoRequest(@Size(max = 2000) String observacoes, Boolean encerrar) {
    }

    public record TransferirRequest(@NotNull Long corretorId) {
    }
}
