package io.github.imob.imovel.repository;

import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.imovel.dto.ImovelDtos.FiltroBusca;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.shared.persistence.Textos;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Busca pública de imóveis com JPA Specifications (seção 4.2). Só aprovados e disponíveis aparecem. */
public final class ImovelSpecifications {

    private ImovelSpecifications() {
    }

    public static Specification<Imovel> busca(FiltroBusca f) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.equal(root.get("statusAprovacao"), StatusAprovacao.APROVADO));
            p.add(disponivel(root, cb, f.finalidade()));
            if (f.tipoId() != null) {
                p.add(cb.equal(root.get("tipo").get("id"), f.tipoId()));
            }
            if (f.bairroId() != null) {
                p.add(cb.equal(root.get("bairro").get("id"), f.bairroId()));
            }
            if (f.cidadeId() != null) {
                p.add(cb.equal(root.get("bairro").get("cidade").get("id"), f.cidadeId()));
            }
            if (f.cidade() != null && !f.cidade().isBlank()) {
                p.add(cb.like(root.get("bairro").get("cidade").get("nomeNormalizado"),
                        "%" + Textos.normalizar(f.cidade()) + "%"));
            }
            if (f.bairro() != null && !f.bairro().isBlank()) {
                p.add(cb.like(root.get("bairro").get("nomeNormalizado"), "%" + Textos.normalizar(f.bairro()) + "%"));
            }
            if (f.precoMin() != null || f.precoMax() != null) {
                p.add(faixaPreco(root, cb, f.finalidade(), f.precoMin(), f.precoMax()));
            }
            if (f.quartosMin() != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("quartos"), f.quartosMin()));
            }
            if (f.banheirosMin() != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("banheiros"), f.banheirosMin()));
            }
            if (f.vagasMin() != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("vagas"), f.vagasMin()));
            }
            if (f.areaMin() != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("areaTotal"), f.areaMin()));
            }
            if (f.areaMax() != null) {
                p.add(cb.lessThanOrEqualTo(root.get("areaTotal"), f.areaMax()));
            }
            if (f.q() != null && !f.q().isBlank()) {
                p.add(cb.like(cb.lower(root.get("titulo")), "%" + f.q().trim().toLowerCase() + "%"));
            }
            if (f.caracteristicas() != null) {
                // Todas as características informadas são exigidas.
                for (Long caracteristicaId : f.caracteristicas()) {
                    Subquery<Long> sub = query.subquery(Long.class);
                    Root<Imovel> sr = sub.from(Imovel.class);
                    Join<Imovel, Caracteristica> c = sr.join("caracteristicas");
                    sub.select(sr.get("id")).where(cb.equal(sr.get("id"), root.get("id")),
                            cb.equal(c.get("id"), caracteristicaId));
                    p.add(cb.exists(sub));
                }
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    private static Predicate disponivel(Root<Imovel> root, CriteriaBuilder cb, Finalidade finalidade) {
        Predicate venda = cb.and(cb.isTrue(root.get("venda")),
                cb.equal(root.get("dispVenda"), StatusDisponibilidade.DISPONIVEL));
        Predicate aluguel = cb.and(cb.isTrue(root.get("aluguel")),
                cb.equal(root.get("dispAluguel"), StatusDisponibilidade.DISPONIVEL));
        if (finalidade == Finalidade.VENDA) {
            return venda;
        }
        if (finalidade == Finalidade.ALUGUEL) {
            return aluguel;
        }
        return cb.or(venda, aluguel);
    }

    /** A faixa de preço vale para o preço da finalidade escolhida; sem finalidade, para qualquer uma. */
    private static Predicate faixaPreco(Root<Imovel> root, CriteriaBuilder cb, Finalidade finalidade,
                                        BigDecimal min, BigDecimal max) {
        Predicate venda = faixa(root, cb, "precoVenda", min, max);
        Predicate aluguel = faixa(root, cb, "valorAluguel", min, max);
        if (finalidade == Finalidade.VENDA) {
            return venda;
        }
        if (finalidade == Finalidade.ALUGUEL) {
            return aluguel;
        }
        return cb.or(cb.and(cb.isTrue(root.get("venda")), venda), cb.and(cb.isTrue(root.get("aluguel")), aluguel));
    }

    private static Predicate faixa(Root<Imovel> root, CriteriaBuilder cb, String campo, BigDecimal min, BigDecimal max) {
        List<Predicate> p = new ArrayList<>();
        p.add(cb.isNotNull(root.get(campo)));
        if (min != null) {
            p.add(cb.greaterThanOrEqualTo(root.get(campo), min));
        }
        if (max != null) {
            p.add(cb.lessThanOrEqualTo(root.get(campo), max));
        }
        return cb.and(p.toArray(Predicate[]::new));
    }
}
