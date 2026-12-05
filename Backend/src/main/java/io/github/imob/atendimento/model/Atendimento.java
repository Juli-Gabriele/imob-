package io.github.imob.atendimento.model;

import io.github.imob.cliente.model.Cliente;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.shared.persistence.EntidadeBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/**
 * Vínculo corretor × cliente (seção 2.3). Define o que o corretor pode ver.
 * Sem corretor, o atendimento fica na fila para o admin atribuir.
 */
@Getter
@Setter
@Entity
@Table(name = "atendimento")
public class Atendimento extends EntidadeBase {

    public enum Status { ATIVO, ENCERRADO }

    public enum Origem { CONVERSA, VISITA, PROPOSTA, CADASTRO_CORRETOR, ATRIBUICAO_ADMIN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private Status status = Status.ATIVO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private Origem origem;

    @Column(nullable = false)
    private Instant inicio;

    private Instant fim;

    /** Observações internas: nunca aparecem para o cliente. */
    @Column(length = 2000)
    private String observacoes;

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }

    public Long clienteId() {
        return cliente.getId();
    }
}
