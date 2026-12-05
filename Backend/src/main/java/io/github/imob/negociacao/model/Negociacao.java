package io.github.imob.negociacao.model;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.cliente.model.Cliente;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.proposta.model.Proposta;
import io.github.imob.proprietario.model.Proprietario;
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

/** Negociação (seção 4.9). A etapa diz onde o processo está; o status, se terminou. */
@Getter
@Setter
@Entity
@Table(name = "negociacao")
public class Negociacao extends EntidadeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "imovel_id", nullable = false)
    private Imovel imovel;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "proprietario_id", nullable = false)
    private Proprietario proprietario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    /** Proposta aceita: opcional até a aceitação. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "proposta_id")
    private Proposta proposta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "atendimento_id")
    private Atendimento atendimento;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private Proposta.Tipo tipo;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private EtapaNegociacao etapa;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private StatusNegociacao status = StatusNegociacao.EM_ANDAMENTO;

    @Column(name = "valor_final", precision = 15, scale = 2)
    private BigDecimal valorFinal;

    @Column(nullable = false)
    private Instant inicio;

    private Instant conclusao;

    @Version
    private Long version;

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }

    public boolean parte(Long usuarioId) {
        return usuarioId.equals(cliente.getId()) || usuarioId.equals(proprietario.getId());
    }
}
