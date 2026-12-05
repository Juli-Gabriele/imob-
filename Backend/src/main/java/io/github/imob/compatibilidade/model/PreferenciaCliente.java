package io.github.imob.compatibilidade.model;

import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.catalogo.model.Cidade;
import io.github.imob.catalogo.model.TipoImovel;
import io.github.imob.shared.persistence.EntidadeBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;

/** Preferências do cliente (seção 6.1), 1 por cliente. Campo nulo significa "não importa". */
@Getter
@Setter
@Entity
@Table(name = "preferencia_cliente")
public class PreferenciaCliente extends EntidadeBase {

    public enum FinalidadeDesejada { COMPRA, ALUGUEL, AMBAS }

    public enum AceitaCondominio { SIM, NAO, INDIFERENTE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_id", nullable = false, unique = true)
    private Long clienteId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private FinalidadeDesejada finalidade;

    @ManyToMany
    @JoinTable(name = "preferencia_tipo", joinColumns = @JoinColumn(name = "preferencia_id"),
            inverseJoinColumns = @JoinColumn(name = "tipo_id"))
    private Set<TipoImovel> tipos = new HashSet<>();

    @ManyToMany
    @JoinTable(name = "preferencia_cidade", joinColumns = @JoinColumn(name = "preferencia_id"),
            inverseJoinColumns = @JoinColumn(name = "cidade_id"))
    private Set<Cidade> cidades = new HashSet<>();

    @ManyToMany
    @JoinTable(name = "preferencia_bairro", joinColumns = @JoinColumn(name = "preferencia_id"),
            inverseJoinColumns = @JoinColumn(name = "bairro_id"))
    private Set<Bairro> bairros = new HashSet<>();

    @ManyToMany
    @JoinTable(name = "preferencia_caracteristica", joinColumns = @JoinColumn(name = "preferencia_id"),
            inverseJoinColumns = @JoinColumn(name = "caracteristica_id"))
    private Set<Caracteristica> caracteristicas = new HashSet<>();

    @Column(name = "preco_compra_min", precision = 15, scale = 2)
    private BigDecimal precoCompraMin;

    @Column(name = "preco_compra_max", precision = 15, scale = 2)
    private BigDecimal precoCompraMax;

    @Column(name = "preco_aluguel_min", precision = 15, scale = 2)
    private BigDecimal precoAluguelMin;

    @Column(name = "preco_aluguel_max", precision = 15, scale = 2)
    private BigDecimal precoAluguelMax;

    @Column(name = "preco_max_rigido", nullable = false)
    private boolean precoMaxRigido;

    @Column(name = "quartos_min")
    private Integer quartosMin;

    @Column(name = "quartos_max")
    private Integer quartosMax;

    @Column(name = "banheiros_min")
    private Integer banheirosMin;

    @Column(name = "vagas_min")
    private Integer vagasMin;

    @Column(name = "area_min", precision = 10, scale = 2)
    private BigDecimal areaMin;

    @Column(name = "area_max", precision = 10, scale = 2)
    private BigDecimal areaMax;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "aceita_condominio", length = 12)
    private AceitaCondominio aceitaCondominio;

    @Column(name = "condominio_max", precision = 15, scale = 2)
    private BigDecimal condominioMax;
}
