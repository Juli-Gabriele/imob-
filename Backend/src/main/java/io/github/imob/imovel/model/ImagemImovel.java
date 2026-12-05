package io.github.imob.imovel.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

/** Imagem de um imóvel (seção 4.3). O arquivo fica no StorageService; aqui só os metadados. */
@Getter
@Setter
@Entity
@Table(name = "imagem_imovel")
public class ImagemImovel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "imovel_id", nullable = false)
    private Imovel imovel;

    @Column(nullable = false, length = 300)
    private String caminho;

    @Column(name = "nome_original", length = 255)
    private String nomeOriginal;

    @Column(nullable = false, length = 50)
    private String mime;

    @Column(nullable = false)
    private long tamanho;

    @Column(nullable = false)
    private int ordem;

    @Column(nullable = false)
    private boolean capa;

    @Column(name = "enviada_em", nullable = false)
    private Instant enviadaEm;
}
