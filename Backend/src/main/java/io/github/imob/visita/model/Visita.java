package io.github.imob.visita.model;

import io.github.imob.cliente.model.Cliente;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.shared.exception.TransicaoInvalidaException;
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
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "visita")
public class Visita extends EntidadeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "imovel_id", nullable = false)
    private Imovel imovel;

    /** Obrigatório ao ser confirmada (RN12). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private Finalidade finalidade;

    /** Horário pedido (ou o novo horário proposto num reagendamento). */
    @Column(name = "inicio_solicitado", nullable = false)
    private Instant inicioSolicitado;

    @Column(name = "inicio_confirmado")
    private Instant inicioConfirmado;

    @Column(name = "duracao_min", nullable = false)
    private int duracaoMin;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private StatusVisita status = StatusVisita.SOLICITADA;

    /** Quem pediu o reagendamento: a outra parte é quem confirma. */
    @Column(name = "reagendamento_por")
    private Long reagendamentoPor;

    @Column(length = 1000)
    private String observacoes;

    @Column(name = "motivo_cancelamento", length = 500)
    private String motivoCancelamento;

    @Column(length = 1000)
    private String resultado;

    @Version
    private Long version;

    public void mudar(StatusVisita destino) {
        if (!status.podeIrPara(destino)) {
            throw new TransicaoInvalidaException(status, destino);
        }
        status = destino;
    }

    public Instant inicioEfetivo() {
        return inicioConfirmado != null ? inicioConfirmado : inicioSolicitado;
    }

    public Long clienteId() {
        return cliente.getId();
    }

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }
}
