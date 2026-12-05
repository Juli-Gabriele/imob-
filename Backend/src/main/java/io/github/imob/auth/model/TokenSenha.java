package io.github.imob.auth.model;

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

/** Token de uso único para recuperação de senha (30 min) e ativação de lead (72 h). */
@Getter
@Setter
@Entity
@Table(name = "token_senha")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TokenSenha {

    public enum Tipo { RECUPERACAO, ATIVACAO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private Tipo tipo;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    @Column(name = "expira_em", nullable = false)
    private Instant expiraEm;

    @Column(name = "usado_em")
    private Instant usadoEm;

    public TokenSenha(Long usuarioId, String tokenHash, Tipo tipo, Instant expiraEm) {
        this.usuarioId = usuarioId;
        this.tokenHash = tokenHash;
        this.tipo = tipo;
        this.criadoEm = Instant.now();
        this.expiraEm = expiraEm;
    }

    public boolean valido(Instant agora) {
        return usadoEm == null && expiraEm.isAfter(agora);
    }
}
