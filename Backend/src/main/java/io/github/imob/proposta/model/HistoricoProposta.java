package io.github.imob.proposta.model;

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

/** Toda mudança de status de proposta gera um registro (RN17). Autor nulo = sistema. */
@Getter
@Entity
@Table(name = "historico_proposta")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class HistoricoProposta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "proposta_id", nullable = false)
    private Long propostaId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status_de", length = 20)
    private StatusProposta statusDe;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status_para", nullable = false, length = 20)
    private StatusProposta statusPara;

    @Column(name = "autor_id")
    private Long autorId;

    @Column(length = 1000)
    private String justificativa;

    @Column(nullable = false)
    private Instant data;

    public HistoricoProposta(Long propostaId, StatusProposta de, StatusProposta para, Long autorId, String justificativa) {
        this.propostaId = propostaId;
        this.statusDe = de;
        this.statusPara = para;
        this.autorId = autorId;
        this.justificativa = justificativa;
        this.data = Instant.now();
    }
}
