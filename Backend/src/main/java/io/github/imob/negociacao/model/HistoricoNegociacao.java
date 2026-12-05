package io.github.imob.negociacao.model;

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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/**
 * Toda mudança de negociação registra autor, data e alteração (RN25). Observações
 * internas ({@code interna = true}) só aparecem para corretor e admin.
 */
@Getter
@Entity
@Table(name = "historico_negociacao")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class HistoricoNegociacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "negociacao_id", nullable = false)
    private Long negociacaoId;

    @Column(name = "autor_id")
    private Long autorId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "etapa_de", length = 30)
    private EtapaNegociacao etapaDe;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "etapa_para", length = 30)
    private EtapaNegociacao etapaPara;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status_de", length = 20)
    private StatusNegociacao statusDe;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status_para", length = 20)
    private StatusNegociacao statusPara;

    @Column(length = 2000)
    private String observacao;

    @Column(nullable = false)
    private boolean interna;

    @Column(nullable = false)
    private Instant data;

    public HistoricoNegociacao(Long negociacaoId, Long autorId, EtapaNegociacao etapaDe, EtapaNegociacao etapaPara,
                               StatusNegociacao statusDe, StatusNegociacao statusPara, String observacao,
                               boolean interna) {
        this.negociacaoId = negociacaoId;
        this.autorId = autorId;
        this.etapaDe = etapaDe;
        this.etapaPara = etapaPara;
        this.statusDe = statusDe;
        this.statusPara = statusPara;
        this.observacao = observacao;
        this.interna = interna;
        this.data = Instant.now();
    }
}
