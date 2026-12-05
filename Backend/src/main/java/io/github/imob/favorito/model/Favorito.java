package io.github.imob.favorito.model;

import io.github.imob.imovel.model.Imovel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Favorito de um cliente. Restrição única (cliente, imóvel) (seção 4.4, RN08). */
@Getter
@Entity
@Table(name = "favorito", uniqueConstraints = @UniqueConstraint(columnNames = {"cliente_id", "imovel_id"}))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Favorito {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_id", nullable = false)
    private Long clienteId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "imovel_id", nullable = false)
    private Imovel imovel;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm;

    public Favorito(Long clienteId, Imovel imovel) {
        this.clienteId = clienteId;
        this.imovel = imovel;
        this.criadoEm = Instant.now();
    }
}
