package io.github.imob.imovel.model;

import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.catalogo.model.TipoImovel;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.proprietario.model.Proprietario;
import io.github.imob.shared.exception.TransicaoInvalidaException;
import io.github.imob.shared.persistence.EntidadeBase;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Imóvel com dois eixos de estado independentes: aprovação e disponibilidade por finalidade (seção 5.1). */
@Getter
@Setter
@Entity
@Table(name = "imovel")
public class Imovel extends EntidadeBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "proprietario_id", nullable = false)
    private Proprietario proprietario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corretor_id")
    private Corretor corretor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tipo_id", nullable = false)
    private TipoImovel tipo;

    @Column(nullable = false, length = 120)
    private String titulo;

    @Column(length = 5000)
    private String descricao;

    @Column(nullable = false)
    private boolean venda;

    @Column(nullable = false)
    private boolean aluguel;

    @Column(name = "preco_venda", precision = 15, scale = 2)
    private BigDecimal precoVenda;

    @Column(name = "valor_aluguel", precision = 15, scale = 2)
    private BigDecimal valorAluguel;

    @Column(precision = 15, scale = 2)
    private BigDecimal condominio;

    @Column(precision = 15, scale = 2)
    private BigDecimal iptu;

    @Column(nullable = false, length = 8)
    private String cep;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bairro_id", nullable = false)
    private Bairro bairro;

    @Column(nullable = false, length = 200)
    private String logradouro;

    @Column(length = 20)
    private String numero;

    @Column(length = 100)
    private String complemento;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(name = "area_total", precision = 10, scale = 2)
    private BigDecimal areaTotal;

    @Column(name = "area_construida", precision = 10, scale = 2)
    private BigDecimal areaConstruida;

    @Column(nullable = false)
    private int quartos;

    @Column(nullable = false)
    private int suites;

    @Column(nullable = false)
    private int banheiros;

    @Column(nullable = false)
    private int vagas;

    @ManyToMany
    @JoinTable(name = "imovel_caracteristica",
            joinColumns = @JoinColumn(name = "imovel_id"),
            inverseJoinColumns = @JoinColumn(name = "caracteristica_id"))
    private Set<Caracteristica> caracteristicas = new HashSet<>();

    @OneToMany(mappedBy = "imovel", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem asc")
    private List<ImagemImovel> imagens = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "status_aprovacao", nullable = false, length = 20)
    private StatusAprovacao statusAprovacao = StatusAprovacao.RASCUNHO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "disp_venda", length = 20)
    private StatusDisponibilidade dispVenda;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "disp_aluguel", length = 20)
    private StatusDisponibilidade dispAluguel;

    @Column(name = "motivo_rejeicao", length = 500)
    private String motivoRejeicao;

    @Column(nullable = false)
    private long visualizacoes;

    @Column(name = "publicado_em")
    private Instant publicadoEm;

    @Version
    private Long version;

    /** Publicado = aprovação APROVADO e pelo menos uma finalidade DISPONIVEL (RN06). */
    public boolean publicado() {
        return statusAprovacao == StatusAprovacao.APROVADO
                && (dispVenda == StatusDisponibilidade.DISPONIVEL || dispAluguel == StatusDisponibilidade.DISPONIVEL);
    }

    public boolean oferece(Finalidade finalidade) {
        return finalidade == Finalidade.VENDA ? venda : aluguel;
    }

    public StatusDisponibilidade disponibilidade(Finalidade finalidade) {
        return finalidade == Finalidade.VENDA ? dispVenda : dispAluguel;
    }

    public boolean disponivelPara(Finalidade finalidade) {
        return statusAprovacao == StatusAprovacao.APROVADO && oferece(finalidade)
                && disponibilidade(finalidade) == StatusDisponibilidade.DISPONIVEL;
    }

    public BigDecimal preco(Finalidade finalidade) {
        return finalidade == Finalidade.VENDA ? precoVenda : valorAluguel;
    }

    public void mudarAprovacao(StatusAprovacao destino) {
        if (!statusAprovacao.podeIrPara(destino)) {
            throw new TransicaoInvalidaException(statusAprovacao, destino);
        }
        statusAprovacao = destino;
    }

    public void mudarDisponibilidade(Finalidade finalidade, StatusDisponibilidade destino) {
        if (!oferece(finalidade)) {
            throw new TransicaoInvalidaException("O imóvel não é oferecido para " + finalidade + ".");
        }
        StatusDisponibilidade atual = disponibilidade(finalidade);
        if (atual == null || !atual.podeIrPara(destino)) {
            throw new TransicaoInvalidaException(atual == null ? StatusDisponibilidade.INDISPONIVEL : atual, destino);
        }
        definirDisponibilidade(finalidade, destino);
    }

    /**
     * Marcação manual pelo corretor ou admin (negócio fechado ou em andamento fora da plataforma).
     * Não segue a máquina de estado; quem chama valida a permissão e o motivo.
     */
    public void marcarDisponibilidadeManual(Finalidade finalidade, StatusDisponibilidade destino) {
        if (!oferece(finalidade)) {
            throw new TransicaoInvalidaException("O imóvel não é oferecido para " + finalidade + ".");
        }
        definirDisponibilidade(finalidade, destino);
    }

    /** Regra cruzada: imóvel vendido tem o aluguel colocado em INDISPONIVEL. */
    private void definirDisponibilidade(Finalidade finalidade, StatusDisponibilidade valor) {
        if (finalidade == Finalidade.VENDA) {
            dispVenda = valor;
            if (valor == StatusDisponibilidade.VENDIDO && aluguel) {
                dispAluguel = StatusDisponibilidade.INDISPONIVEL;
            }
        } else {
            dispAluguel = valor;
        }
    }

    public Optional<ImagemImovel> capa() {
        return imagens.stream().filter(ImagemImovel::isCapa).findFirst();
    }

    public Long proprietarioId() {
        return proprietario.getId();
    }

    public Long corretorId() {
        return corretor == null ? null : corretor.getId();
    }
}
