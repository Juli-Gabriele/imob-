package io.github.imob.shared.audit.model;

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

/** Registro de auditoria (seção 4.11). Nunca guarda senha, token, CPF completo ou mensagens. */
@Getter
@Entity
@Table(name = "auditoria")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Auditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "autor_id")
    private Long autorId;

    @Column(nullable = false, length = 60)
    private String acao;

    @Column(nullable = false, length = 60)
    private String entidade;

    @Column(name = "entidade_id")
    private Long entidadeId;

    @Column(name = "dados_json", length = 4000)
    private String dadosJson;

    @Column(length = 64)
    private String ip;

    @Column(nullable = false)
    private Instant data;

    public Auditoria(Long autorId, String acao, String entidade, Long entidadeId, String dadosJson, String ip) {
        this.autorId = autorId;
        this.acao = acao;
        this.entidade = entidade;
        this.entidadeId = entidadeId;
        this.dadosJson = dadosJson;
        this.ip = ip;
        this.data = Instant.now();
    }
}
