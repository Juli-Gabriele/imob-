package io.github.imob.imovel.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Registro de visualização, para contar no máximo uma vez por usuário ou IP a cada 24 h. */
@Getter
@Entity
@Table(name = "visualizacao_imovel")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class VisualizacaoImovel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "imovel_id", nullable = false)
    private Long imovelId;

    @Column(name = "usuario_id")
    private Long usuarioId;

    /** Hash do IP (não guardamos o IP em claro). */
    @Column(name = "ip_hash", length = 64)
    private String ipHash;

    @Column(name = "visto_em", nullable = false)
    private Instant vistoEm;

    public VisualizacaoImovel(Long imovelId, Long usuarioId, String ipHash) {
        this.imovelId = imovelId;
        this.usuarioId = usuarioId;
        this.ipHash = ipHash;
        this.vistoEm = Instant.now();
    }
}
