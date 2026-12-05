package io.github.imob.proposta.model;

import io.github.imob.cliente.model.Cliente;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.proprietario.model.Proprietario;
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

import java.math.BigDecimal;
import java.time.Instant;

/** Proposta de compra ou aluguel (seção 4.8). Contraproposta é uma nova proposta ligada à original. */
@Getter
@Setter
@Entity
@Table(name = "proposta")
public class Proposta extends EntidadeBase {

    public enum Tipo {
        COMPRA, ALUGUEL;

        public Finalidade finalidade() {
            return this == COMPRA ? Finalidade.VENDA : Finalidade.ALUGUEL;
        }
    }

    public enum Origem { PLATAFORMA, EXTERNA }

    /** Quem fez a proposta: o cliente ou o proprietário (contraproposta). */
    public enum Autor { CLIENTE, PROPRIETARIO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "imovel_id", nullable = false)
    private Imovel imovel;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "proprietario_id", nullable = false)
    private Proprietario proprietario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    /** Para contrapropostas: aponta para a proposta original. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "proposta_origem_id")
    private Proposta propostaOrigem;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 15)
    private Autor autor;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 15)
    private Origem origem;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private Tipo tipo;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal valor;

    @Column(length = 2000)
    private String condicoes;

    @Column(name = "forma_pagamento", length = 200)
    private String formaPagamento;

    @Column(nullable = false)
    private Instant validade;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private StatusProposta status;

    @Column(length = 1000)
    private String justificativa;

    @Version
    private Long version;

    /** Muda o status validando a máquina de estado. Devolve o status anterior. */
    public StatusProposta mudar(StatusProposta destino) {
        if (!status.podeIrPara(destino)) {
            throw new TransicaoInvalidaException(status, destino);
        }
        StatusProposta anterior = status;
        status = destino;
        return anterior;
    }

    public Long clienteId() {
        return cliente.getId();
    }

    public Long proprietarioId() {
        return proprietario.getId();
    }

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }
}
