package io.github.imob.mensagem.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Mensagem de texto puro, 1 a 2.000 caracteres. Nunca editada nem apagada (RN24). */
@Getter
@Entity
@Table(name = "mensagem")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Mensagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conversa_id", nullable = false)
    private Conversa conversa;

    @Column(name = "remetente_id", nullable = false)
    private Long remetenteId;

    @Column(nullable = false, length = 2000)
    private String conteudo;

    @Column(name = "enviada_em", nullable = false)
    private Instant enviadaEm;

    @Setter
    @Column(name = "lida_em")
    private Instant lidaEm;

    public Mensagem(Conversa conversa, Long remetenteId, String conteudo) {
        this.conversa = conversa;
        this.remetenteId = remetenteId;
        this.conteudo = conteudo;
        this.enviadaEm = Instant.now();
    }
}
