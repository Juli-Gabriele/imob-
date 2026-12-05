package io.github.imob.notificacao.model;

import io.github.imob.notificacao.event.NotificacaoEvento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "notificacao")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 60)
    private String tipo;

    @Column(nullable = false, length = 150)
    private String titulo;

    @Column(length = 1000)
    private String conteudo;

    @Column(name = "recurso_tipo", length = 40)
    private String recursoTipo;

    @Column(name = "recurso_id")
    private Long recursoId;

    @Column(name = "criada_em", nullable = false)
    private Instant criadaEm;

    @Column(name = "lida_em")
    private Instant lidaEm;

    public Notificacao(NotificacaoEvento e) {
        this.usuarioId = e.destinatarioId();
        this.tipo = e.tipo();
        this.titulo = e.titulo();
        this.conteudo = e.conteudo();
        this.recursoTipo = e.recursoTipo();
        this.recursoId = e.recursoId();
        this.criadaEm = Instant.now();
    }
}
