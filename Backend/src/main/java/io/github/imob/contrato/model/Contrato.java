package io.github.imob.contrato.model;

import io.github.imob.shared.persistence.EntidadeBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** Contrato emitido pelo corretor ao fim da negociação, assinado por cliente, proprietário e corretor. */
@Getter
@Setter
@Entity
@Table(name = "contrato")
public class Contrato extends EntidadeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "negociacao_id", nullable = false)
    private Long negociacaoId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private StatusContrato status = StatusContrato.AGUARDANDO_ASSINATURAS;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal valor;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "prazo_meses")
    private Integer prazoMeses;

    @Column(length = 4000)
    private String clausulas;

    @Column(name = "emitido_por", nullable = false)
    private Long emitidoPor;

    @Column(name = "assinatura_cliente_em")
    private Instant assinaturaClienteEm;

    @Column(name = "assinatura_proprietario_em")
    private Instant assinaturaProprietarioEm;

    @Column(name = "assinatura_corretor_em")
    private Instant assinaturaCorretorEm;

    @Column(name = "assinado_em")
    private Instant assinadoEm;

    @Column(name = "motivo_cancelamento", length = 1000)
    private String motivoCancelamento;

    @Version
    private Long version;

    public Instant assinatura(ParteContrato parte) {
        return switch (parte) {
            case CLIENTE -> assinaturaClienteEm;
            case PROPRIETARIO -> assinaturaProprietarioEm;
            case CORRETOR -> assinaturaCorretorEm;
        };
    }

    /** Registra a assinatura; quando as três partes assinaram, o contrato fica ASSINADO. Devolve true nesse caso. */
    public boolean assinar(ParteContrato parte) {
        Instant agora = Instant.now();
        switch (parte) {
            case CLIENTE -> assinaturaClienteEm = agora;
            case PROPRIETARIO -> assinaturaProprietarioEm = agora;
            case CORRETOR -> assinaturaCorretorEm = agora;
        }
        if (assinaturaClienteEm != null && assinaturaProprietarioEm != null && assinaturaCorretorEm != null) {
            status = StatusContrato.ASSINADO;
            assinadoEm = agora;
            return true;
        }
        return false;
    }
}
