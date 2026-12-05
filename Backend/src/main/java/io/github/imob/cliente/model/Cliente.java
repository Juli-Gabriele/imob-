package io.github.imob.cliente.model;

import io.github.imob.usuario.model.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

/** Perfil de cliente (seção 2.4), ligado 1:1 a {@link Usuario} pelo mesmo id. */
@Getter
@Setter
@Entity
@Table(name = "cliente")
public class Cliente {

    @Id
    private Long id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id")
    private Usuario usuario;

    @Column(nullable = false, length = 120)
    private String nome;

    /** Obrigatório para enviar proposta; opcional no cadastro. */
    @Column(unique = true, length = 11)
    private String cpf;

    @Column(length = 20)
    private String telefone;

    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;

    @Column(name = "foto_url", length = 500)
    private String fotoUrl;
}
