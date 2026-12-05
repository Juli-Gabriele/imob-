package io.github.imob.catalogo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "tipo_imovel")
public class TipoImovel {

    /** Nome do tipo "terreno": área construída pode ser maior que a total só neste caso. */
    public static final String TERRENO = "Terreno";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String nome;

    @Column(nullable = false)
    private boolean ativo = true;

    public boolean terreno() {
        return TERRENO.equalsIgnoreCase(nome);
    }
}
