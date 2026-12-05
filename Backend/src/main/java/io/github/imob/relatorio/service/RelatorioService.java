package io.github.imob.relatorio.service;

import io.github.imob.imovel.service.ImovelAcesso;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.security.UsuarioLogado;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Relatórios administrativos e indicadores (seção 4.11). Módulo só de leitura, que agrega
 * dados de vários módulos com consultas JPQL.
 */
@Service
@RequiredArgsConstructor
public class RelatorioService {

    private static final int TOP = 10;

    private final EntityManager em;
    private final ImovelService imovelService;
    private final ImovelAcesso imovelAcesso;

    public record Periodo(Instant inicio, Instant fim) {
    }

    /** Período obrigatório, de até 12 meses. */
    public static Periodo periodo(LocalDate inicio, LocalDate fim) {
        if (inicio == null || fim == null) {
            throw new RegraNegocioException("PERIODO_OBRIGATORIO", "Informe o período (inicio e fim).");
        }
        if (fim.isBefore(inicio)) {
            throw new RegraNegocioException("PERIODO_INVALIDO", "O fim do período é anterior ao início.");
        }
        if (ChronoUnit.MONTHS.between(inicio, fim) >= 12) {
            throw new RegraNegocioException("PERIODO_INVALIDO", "O período pode ter no máximo 12 meses.");
        }
        return new Periodo(inicio.atStartOfDay(Fusos.NEGOCIO).toInstant(),
                fim.plusDays(1).atStartOfDay(Fusos.NEGOCIO).toInstant());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> relatorio(String tipo, Periodo p) {
        return switch (tipo) {
            case "properties" -> imoveis(p);
            case "clients" -> clientes(p);
            case "visits" -> visitas(p);
            case "proposals" -> propostas(p);
            case "negotiations" -> negociacoes(p);
            case "brokers" -> corretores(p);
            default -> throw new NaoEncontradoException("Relatório não encontrado.");
        };
    }

    private Map<String, Object> imoveis(Periodo p) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("porAprovacao", agrupar("select i.statusAprovacao, count(i) from Imovel i group by i.statusAprovacao", null));
        r.put("venda", agrupar("select i.dispVenda, count(i) from Imovel i where i.venda = true group by i.dispVenda", null));
        r.put("aluguel", agrupar("select i.dispAluguel, count(i) from Imovel i where i.aluguel = true group by i.dispAluguel", null));
        r.put("maisVistos", em.createQuery("""
                        select i.id, i.titulo, i.visualizacoes from Imovel i order by i.visualizacoes desc, i.id
                        """, Tuple.class).setMaxResults(TOP).getResultList().stream()
                .map(t -> Map.of("imovelId", t.get(0), "titulo", t.get(1), "visualizacoes", t.get(2))).toList());
        r.put("maisFavoritados", em.createQuery("""
                        select f.imovel.id, f.imovel.titulo, count(f) from Favorito f
                        where f.criadoEm >= :inicio and f.criadoEm < :fim
                        group by f.imovel.id, f.imovel.titulo order by count(f) desc
                        """, Tuple.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim())
                .setMaxResults(TOP).getResultList().stream()
                .map(t -> Map.of("imovelId", t.get(0), "titulo", t.get(1), "favoritos", t.get(2))).toList());
        return r;
    }

    private Map<String, Object> clientes(Periodo p) {
        List<Instant> datas = em.createQuery("""
                        select u.criadoEm from Usuario u join u.papeis papel
                        where papel = io.github.imob.usuario.model.Papel.CLIENTE and u.criadoEm >= :inicio and u.criadoEm < :fim
                        """, Instant.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim()).getResultList();
        Map<String, Long> porMes = new TreeMap<>();
        datas.forEach(d -> porMes.merge(YearMonth.from(d.atZone(Fusos.NEGOCIO)).toString(), 1L, Long::sum));
        return Map.of("cadastradosPorMes", porMes, "total", (long) datas.size());
    }

    private Map<String, Object> visitas(Periodo p) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("porStatus", agrupar("""
                select v.status, count(v) from Visita v
                where v.inicioSolicitado >= :inicio and v.inicioSolicitado < :fim group by v.status
                """, p));
        r.put("porCorretor", em.createQuery("""
                        select v.corretor.id, v.corretor.nome, v.status, count(v) from Visita v
                        where v.corretor is not null and v.inicioSolicitado >= :inicio and v.inicioSolicitado < :fim
                        group by v.corretor.id, v.corretor.nome, v.status
                        """, Tuple.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim())
                .getResultList().stream()
                .map(t -> Map.of("corretorId", t.get(0), "corretor", t.get(1), "status", t.get(2), "total", t.get(3)))
                .toList());
        r.put("taxaVisitaParaProposta", taxaVisitaProposta(p));
        return r;
    }

    /** Visitas concluídas no período cujo cliente depois propôs para o mesmo imóvel. */
    private double taxaVisitaProposta(Periodo p) {
        Long concluidas = em.createQuery("""
                        select count(v) from Visita v where v.status = io.github.imob.visita.model.StatusVisita.CONCLUIDA
                          and v.inicioConfirmado >= :inicio and v.inicioConfirmado < :fim
                        """, Long.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim()).getSingleResult();
        if (concluidas == 0) {
            return 0;
        }
        Long comProposta = em.createQuery("""
                        select count(v) from Visita v where v.status = io.github.imob.visita.model.StatusVisita.CONCLUIDA
                          and v.inicioConfirmado >= :inicio and v.inicioConfirmado < :fim
                          and exists (select 1 from Proposta pr where pr.cliente = v.cliente and pr.imovel = v.imovel
                                      and pr.criadoEm >= v.inicioConfirmado)
                        """, Long.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim()).getSingleResult();
        return Math.round(10000.0 * comProposta / concluidas) / 100.0;
    }

    private Map<String, Object> propostas(Periodo p) {
        return Map.of("porStatus", agrupar("""
                select pr.status, count(pr) from Proposta pr
                where pr.criadoEm >= :inicio and pr.criadoEm < :fim group by pr.status
                """, p));
    }

    private Map<String, Object> negociacoes(Periodo p) {
        List<Tuple> linhas = em.createQuery("""
                        select n.status, count(n), sum(n.valorFinal) from Negociacao n
                        where n.status <> io.github.imob.negociacao.model.StatusNegociacao.EM_ANDAMENTO
                          and n.conclusao >= :inicio and n.conclusao < :fim group by n.status
                        """, Tuple.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim()).getResultList();
        Map<String, Object> r = new LinkedHashMap<>();
        linhas.forEach(t -> r.put(String.valueOf(t.get(0)), Map.of("total", t.get(1),
                "valorTotal", t.get(2) == null ? 0 : t.get(2))));
        return r;
    }

    private Map<String, Object> corretores(Periodo p) {
        List<Tuple> linhas = em.createQuery("""
                        select c.id, c.nome,
                          (select count(v) from Visita v where v.corretor = c
                             and v.inicioSolicitado >= :inicio and v.inicioSolicitado < :fim),
                          (select count(pr) from Proposta pr where pr.corretor = c
                             and pr.criadoEm >= :inicio and pr.criadoEm < :fim),
                          (select count(n) from Negociacao n where n.corretor = c
                             and n.status = io.github.imob.negociacao.model.StatusNegociacao.CONCLUIDA
                             and n.conclusao >= :inicio and n.conclusao < :fim)
                        from Corretor c order by c.nome
                        """, Tuple.class).setParameter("inicio", p.inicio()).setParameter("fim", p.fim()).getResultList();
        return Map.of("corretores", linhas.stream().map(t -> Map.of("corretorId", t.get(0), "nome", t.get(1),
                "visitas", t.get(2), "propostas", t.get(3), "negociacoesConcluidas", t.get(4))).toList());
    }

    /** Indicadores de um imóvel do proprietário: visualizações, favoritos, visitas e propostas. */
    @Transactional(readOnly = true)
    public Map<String, Object> indicadoresImovel(UsuarioLogado u, Long imovelId) {
        var imovel = imovelService.obter(imovelId);
        if (!imovelAcesso.dono(u, imovel)) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("imovelId", imovelId);
        r.put("visualizacoes", imovel.getVisualizacoes());
        r.put("favoritos", contar("select count(f) from Favorito f where f.imovel.id = :id", imovelId));
        r.put("visitas", agruparPorId("select v.status, count(v) from Visita v where v.imovel.id = :id group by v.status", imovelId));
        r.put("propostas", agruparPorId("select p.status, count(p) from Proposta p where p.imovel.id = :id group by p.status", imovelId));
        return r;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> indicadoresCorretor(Long corretorId) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("atendimentosAtivos", contar("""
                select count(a) from Atendimento a where a.corretor.id = :id
                  and a.status = io.github.imob.atendimento.model.Atendimento.Status.ATIVO
                """, corretorId));
        r.put("imoveisResponsavel", contar("select count(i) from Imovel i where i.corretor.id = :id", corretorId));
        r.put("visitas", agruparPorId("select v.status, count(v) from Visita v where v.corretor.id = :id group by v.status", corretorId));
        r.put("visitasPendentesDeResultado", em.createQuery("""
                        select count(v) from Visita v where v.corretor.id = :id
                          and v.status = io.github.imob.visita.model.StatusVisita.CONFIRMADA and v.inicioConfirmado < :agora
                        """, Long.class).setParameter("id", corretorId).setParameter("agora", Instant.now()).getSingleResult());
        r.put("propostas", agruparPorId("select p.status, count(p) from Proposta p where p.corretor.id = :id group by p.status", corretorId));
        r.put("negociacoes", agruparPorId("select n.status, count(n) from Negociacao n where n.corretor.id = :id group by n.status", corretorId));
        return r;
    }

    private Map<String, Long> agrupar(String jpql, Periodo p) {
        var q = em.createQuery(jpql, Tuple.class);
        if (p != null) {
            q.setParameter("inicio", p.inicio()).setParameter("fim", p.fim());
        }
        return contagens(q.getResultList());
    }

    private Map<String, Long> agruparPorId(String jpql, Long id) {
        return contagens(em.createQuery(jpql, Tuple.class).setParameter("id", id).getResultList());
    }

    private static Map<String, Long> contagens(List<Tuple> linhas) {
        Map<String, Long> r = new LinkedHashMap<>();
        linhas.forEach(t -> r.put(String.valueOf(t.get(0)), (Long) t.get(1)));
        return r;
    }

    private long contar(String jpql, Long id) {
        return em.createQuery(jpql, Long.class).setParameter("id", id).getSingleResult();
    }
}
