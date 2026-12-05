package io.github.imob.catalogo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/** Parâmetro ajustável pelo admin sem novo deploy (RNF12), como as regras de visita. */
@Getter
@Setter
@Entity
@Table(name = "parametro_sistema")
public class ParametroSistema {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String chave;

    @Column(nullable = false, length = 200)
    private String valor;
}
