package io.github.imob.corretor.model;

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

/** Perfil de corretor (seção 2.6). CRECI e UF do CRECI são obrigatórios. */
@Getter
@Setter
@Entity
@Table(name = "corretor")
public class Corretor {

    @Id
    private Long id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id")
    private Usuario usuario;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, unique = true, length = 11)
    private String cpf;

    @Column(length = 20)
    private String telefone;

    @Column(nullable = false, length = 20)
    private String creci;

    @Column(name = "creci_uf", nullable = false, length = 2)
    private String creciUf;

    /** Disponível para novos atendimentos. */
    @Column(nullable = false)
    private boolean disponivel = true;
}
