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
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/** Análise de um documento da negociação. Sem registro, o documento está PENDENTE. */
@Getter
@Setter
@Entity
@Table(name = "analise_documento")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AnaliseDocumento extends EntidadeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "negociacao_id", nullable = false)
    private Long negociacaoId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 40)
    private TipoAnalise tipo;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private StatusAnalise status = StatusAnalise.PENDENTE;

    @Column(length = 1000)
    private String observacao;

    @Column(name = "analisado_por")
    private Long analisadoPor;

    @Column(name = "analisado_em")
    private Instant analisadoEm;

    public AnaliseDocumento(Long negociacaoId, TipoAnalise tipo) {
        this.negociacaoId = negociacaoId;
        this.tipo = tipo;
    }
}
