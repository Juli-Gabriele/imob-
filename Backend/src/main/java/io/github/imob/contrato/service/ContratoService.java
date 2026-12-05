package io.github.imob.contrato.service;

import io.github.imob.contrato.dto.ContratoDtos.AnaliseRequest;
import io.github.imob.contrato.dto.ContratoDtos.AnaliseResponse;
import io.github.imob.contrato.dto.ContratoDtos.AssinaturaResponse;
import io.github.imob.contrato.dto.ContratoDtos.ContratoResponse;
import io.github.imob.contrato.dto.ContratoDtos.DossieResponse;
import io.github.imob.contrato.dto.ContratoDtos.EmitirContratoRequest;
import io.github.imob.contrato.dto.ContratoDtos.NegociacaoResumo;
import io.github.imob.contrato.model.AnaliseDocumento;
import io.github.imob.contrato.model.Contrato;
import io.github.imob.contrato.model.ParteContrato;
import io.github.imob.contrato.model.StatusAnalise;
import io.github.imob.contrato.model.StatusContrato;
import io.github.imob.contrato.model.TipoAnalise;
import io.github.imob.contrato.repository.AnaliseDocumentoRepository;
import io.github.imob.contrato.repository.ContratoRepository;
import io.github.imob.negociacao.event.NegociacaoEventos;
import io.github.imob.negociacao.model.EtapaNegociacao;
import io.github.imob.negociacao.model.HistoricoNegociacao;
import io.github.imob.negociacao.model.Negociacao;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.negociacao.repository.HistoricoNegociacaoRepository;
import io.github.imob.negociacao.repository.NegociacaoRepository;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.proposta.model.Proposta;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.AcessoNegadoException;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.exception.TransicaoInvalidaException;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Fechamento do negócio: o corretor responsável analisa os documentos, emite o contrato e
 * colhe as assinaturas. A negociação só é concluída com o contrato assinado pelas três partes.
 */
@Service
@RequiredArgsConstructor
public class ContratoService {

    private static final EnumSet<StatusContrato> VIGENTES = EnumSet.of(StatusContrato.AGUARDANDO_ASSINATURAS, StatusContrato.ASSINADO);

    private final ContratoRepository contratos;
    private final AnaliseDocumentoRepository analises;
    private final NegociacaoRepository negociacoes;
    private final HistoricoNegociacaoRepository historico;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;

    @Transactional(readOnly = true)
    public DossieResponse dossie(UsuarioLogado u, Long negociacaoId) {
        Negociacao n = visivel(u, negociacaoId);
        return dossie(n, analises.findByNegociacaoId(n.getId()), contratos.findFirstByNegociacaoIdOrderByIdDesc(n.getId()));
    }

    /** Corretor: negociações sob sua responsabilidade; cliente e proprietário: as suas; admin: todas. */
    @Transactional(readOnly = true)
    public PageResponse<DossieResponse> listar(UsuarioLogado u, StatusNegociacao status, Pageable pageable) {
        Long corretorId = !u.admin() && u.corretor() ? u.id() : null;
        Long parteId = !u.admin() && !u.corretor() ? u.id() : null;
        Page<Negociacao> pagina = negociacoes.buscar(corretorId, parteId, status, pageable);
        List<Long> ids = pagina.getContent().stream().map(Negociacao::getId).toList();
        Map<Long, List<AnaliseDocumento>> porNegociacao = ids.isEmpty() ? Map.of()
                : analises.findByNegociacaoIdIn(ids).stream().collect(Collectors.groupingBy(AnaliseDocumento::getNegociacaoId));
        Map<Long, Contrato> ultimoContrato = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Contrato c : contratos.findByNegociacaoIdInOrderByIdDesc(ids)) {
                ultimoContrato.putIfAbsent(c.getNegociacaoId(), c);
            }
        }
        return PageResponse.of(pagina, n -> dossie(n, porNegociacao.getOrDefault(n.getId(), List.of()),
                Optional.ofNullable(ultimoContrato.get(n.getId()))));
    }

    @Transactional(readOnly = true)
    public boolean assinado(Long negociacaoId) {
        return contratos.existsByNegociacaoIdAndStatus(negociacaoId, StatusContrato.ASSINADO);
    }

    @Transactional(readOnly = true)
    public Optional<Contrato> vigente(Long negociacaoId) {
        return contratos.findFirstByNegociacaoIdAndStatusInOrderByIdDesc(negociacaoId, VIGENTES);
    }

    @Transactional
    public DossieResponse analisar(UsuarioLogado u, Long negociacaoId, TipoAnalise tipo, AnaliseRequest req) {
        Negociacao n = conduzivel(u, negociacaoId);
        if (!tipo.aplicavel(n.getTipo())) {
            throw new RegraNegocioException("ANALISE_NAO_APLICAVEL", "Este documento não se aplica a negócios de " + n.getTipo() + ".");
        }
        if (vigente(n.getId()).isPresent()) {
            throw new ConflitoException("CONTRATO_EMITIDO", "O contrato já foi emitido. Cancele o contrato para refazer as análises.");
        }
        if (req.status() == StatusAnalise.REPROVADO && (req.observacao() == null || req.observacao().isBlank())) {
            throw new RegraNegocioException("MOTIVO_OBRIGATORIO", "Explique o motivo da reprovação.");
        }
        AnaliseDocumento a = analises.findByNegociacaoIdAndTipo(n.getId(), tipo).orElseGet(() -> new AnaliseDocumento(n.getId(), tipo));
        a.setStatus(req.status());
        a.setObservacao(req.observacao() == null || req.observacao().isBlank() ? null : req.observacao().trim());
        a.setAnalisadoPor(req.status() == StatusAnalise.PENDENTE ? null : u.id());
        a.setAnalisadoEm(req.status() == StatusAnalise.PENDENTE ? null : Instant.now());
        analises.save(a);
        registrarHistorico(n, u.id(), "Análise de documentos: " + tipo.descricao() + " — " + req.status()
                + (a.getObservacao() == null ? "" : " (" + a.getObservacao() + ")"), true);
        auditoria.registrar(u.id(), "DOCUMENTO_ANALISADO", "negociacao", n.getId(), Map.of("tipo", tipo, "status", req.status()));
        return dossie(u, n.getId());
    }

    /** Exige proposta aceita e todas as análises aprovadas; leva a negociação para DOCUMENTACAO. */
    @Transactional
    public DossieResponse emitir(UsuarioLogado u, Long negociacaoId, EmitirContratoRequest req) {
        Negociacao n = conduzivel(u, negociacaoId);
        if (n.getProposta() == null) {
            throw new RegraNegocioException("SEM_PROPOSTA_ACEITA", "O contrato só pode ser emitido depois de uma proposta aceita.");
        }
        if (vigente(n.getId()).isPresent()) {
            throw new ConflitoException("CONTRATO_EMITIDO", "Já existe um contrato emitido para esta negociação.");
        }
        Map<TipoAnalise, AnaliseDocumento> porTipo = porTipo(analises.findByNegociacaoId(n.getId()));
        List<String> pendentes = TipoAnalise.para(n.getTipo()).stream()
                .filter(t -> porTipo.get(t) == null || porTipo.get(t).getStatus() != StatusAnalise.APROVADO)
                .map(TipoAnalise::descricao).toList();
        if (!pendentes.isEmpty()) {
            throw new RegraNegocioException("ANALISES_PENDENTES", "Aprove todos os documentos antes de emitir o contrato. Faltam: "
                    + String.join("; ", pendentes) + ".");
        }
        if (n.getTipo() == Proposta.Tipo.ALUGUEL && (req.dataInicio() == null || req.prazoMeses() == null)) {
            throw new RegraNegocioException("DADOS_LOCACAO", "Informe a data de início e o prazo da locação.");
        }
        Contrato c = new Contrato();
        c.setNegociacaoId(n.getId());
        c.setValor(req.valor());
        c.setDataInicio(req.dataInicio());
        c.setPrazoMeses(req.prazoMeses());
        c.setClausulas(req.clausulas() == null || req.clausulas().isBlank() ? null : req.clausulas().trim());
        c.setEmitidoPor(u.id());
        contratos.save(c);
        if (n.getEtapa() != EtapaNegociacao.DOCUMENTACAO) {
            EtapaNegociacao anterior = n.getEtapa();
            n.setEtapa(EtapaNegociacao.DOCUMENTACAO);
            historico.save(new HistoricoNegociacao(n.getId(), u.id(), anterior, EtapaNegociacao.DOCUMENTACAO, n.getStatus(),
                    n.getStatus(), "Contrato emitido: negociação na etapa de documentação.", false));
        } else {
            registrarHistorico(n, u.id(), "Contrato emitido para assinatura.", false);
        }
        auditoria.registrar(u.id(), "CONTRATO_EMITIDO", "negociacao", n.getId(), Map.of("contratoId", c.getId(), "valor", req.valor()));
        for (Long destino : List.of(n.getCliente().getId(), n.getProprietario().getId())) {
            notificar(destino, n, "CONTRATO_EMITIDO", "Contrato disponível para assinatura");
        }
        return dossie(u, n.getId());
    }

    /**
     * Cliente e proprietário assinam a própria parte; o corretor responsável (ou o admin)
     * pode registrar a assinatura de qualquer parte feita presencialmente.
     */
    @Transactional
    public DossieResponse assinar(UsuarioLogado u, Long negociacaoId, ParteContrato parte) {
        Negociacao n = visivel(u, negociacaoId);
        if (n.getStatus() != StatusNegociacao.EM_ANDAMENTO) {
            throw new TransicaoInvalidaException("A negociação já foi " + n.getStatus().name().toLowerCase() + ".");
        }
        Contrato c = contratos.findFirstByNegociacaoIdAndStatusInOrderByIdDesc(n.getId(), EnumSet.of(StatusContrato.AGUARDANDO_ASSINATURAS))
                .orElseThrow(() -> new ConflitoException("SEM_CONTRATO", "Não há contrato aguardando assinaturas."));
        boolean equipe = equipe(u, n);
        boolean propria = switch (parte) {
            case CLIENTE -> Objects.equals(n.getCliente().getId(), u.id());
            case PROPRIETARIO -> Objects.equals(n.getProprietario().getId(), u.id());
            case CORRETOR -> n.getCorretor() == null ? u.admin() : Objects.equals(n.corretorId(), u.id());
        };
        if (!propria && !(equipe && parte != ParteContrato.CORRETOR)) {
            throw new AcessoNegadoException("Você não pode assinar por esta parte.");
        }
        if (c.assinatura(parte) != null) {
            throw new ConflitoException("JA_ASSINADO", "Esta parte já assinou o contrato.");
        }
        boolean completo = c.assinar(parte);
        String quem = switch (parte) {
            case CLIENTE -> "cliente";
            case PROPRIETARIO -> "proprietário";
            case CORRETOR -> "corretor";
        };
        registrarHistorico(n, u.id(), "Contrato assinado pelo " + quem + (propria ? "." : " (registrado pelo corretor)."), false);
        auditoria.registrar(u.id(), "CONTRATO_ASSINADO", "negociacao", n.getId(), Map.of("contratoId", c.getId(), "parte", parte));
        if (completo) {
            registrarHistorico(n, u.id(), "Contrato assinado por todas as partes.", false);
            List<Long> destinos = new ArrayList<>(List.of(n.getCliente().getId(), n.getProprietario().getId()));
            if (n.corretorId() != null) {
                destinos.add(n.corretorId());
            }
            for (Long destino : destinos) {
                notificar(destino, n, "CONTRATO_ASSINADO", "Contrato assinado por todas as partes");
            }
        } else if (n.corretorId() != null && !Objects.equals(n.corretorId(), u.id())) {
            notificar(n.corretorId(), n, "CONTRATO_ASSINATURA", "Nova assinatura no contrato");
        }
        return dossie(u, n.getId());
    }

    @Transactional
    public DossieResponse cancelar(UsuarioLogado u, Long negociacaoId, String motivo) {
        Negociacao n = conduzivel(u, negociacaoId);
        Contrato c = vigente(n.getId()).orElseThrow(() -> new ConflitoException("SEM_CONTRATO", "Não há contrato emitido."));
        c.setStatus(StatusContrato.CANCELADO);
        c.setMotivoCancelamento(motivo.trim());
        registrarHistorico(n, u.id(), "Contrato cancelado: " + motivo.trim(), false);
        auditoria.registrar(u.id(), "CONTRATO_CANCELADO", "negociacao", n.getId(), Map.of("contratoId", c.getId(), "motivo", motivo));
        for (Long destino : List.of(n.getCliente().getId(), n.getProprietario().getId())) {
            notificar(destino, n, "CONTRATO_CANCELADO", "Contrato cancelado");
        }
        return dossie(u, n.getId());
    }

    /** Negociação cancelada: o contrato vigente perde a validade. */
    @EventListener
    public void aoCancelarNegociacao(NegociacaoEventos.Cancelada e) {
        contratos.findFirstByNegociacaoIdAndStatusInOrderByIdDesc(e.negociacaoId(), VIGENTES).ifPresent(c -> {
            c.setStatus(StatusContrato.CANCELADO);
            c.setMotivoCancelamento("Negociação cancelada");
        });
    }

    private Negociacao buscar(Long id) {
        return negociacoes.findById(id).orElseThrow(() -> new NaoEncontradoException("Negociação não encontrada."));
    }

    private boolean equipe(UsuarioLogado u, Negociacao n) {
        return u.admin() || Objects.equals(n.corretorId(), u.id());
    }

    private Negociacao visivel(UsuarioLogado u, Long id) {
        Negociacao n = buscar(id);
        if (!equipe(u, n) && !n.parte(u.id())) {
            throw new NaoEncontradoException("Negociação não encontrada.");
        }
        return n;
    }

    /** Só o corretor responsável ou o admin conduzem; a negociação precisa estar em andamento. */
    private Negociacao conduzivel(UsuarioLogado u, Long id) {
        Negociacao n = buscar(id);
        if (!equipe(u, n)) {
            if (n.parte(u.id())) {
                throw new AcessoNegadoException("Só o corretor responsável ou o admin analisam documentos e emitem o contrato.");
            }
            throw new NaoEncontradoException("Negociação não encontrada.");
        }
        if (n.getStatus() != StatusNegociacao.EM_ANDAMENTO) {
            throw new TransicaoInvalidaException("A negociação já foi " + n.getStatus().name().toLowerCase() + ".");
        }
        return n;
    }

    private void registrarHistorico(Negociacao n, Long autorId, String observacao, boolean interna) {
        historico.save(new HistoricoNegociacao(n.getId(), autorId, n.getEtapa(), n.getEtapa(), n.getStatus(), n.getStatus(),
                observacao, interna));
    }

    private void notificar(Long destino, Negociacao n, String tipo, String titulo) {
        eventos.publishEvent(new NotificacaoEvento(destino, tipo, titulo, "Imóvel \"" + n.getImovel().getTitulo() + "\".",
                "negociacao", n.getId()));
    }

    private static Map<TipoAnalise, AnaliseDocumento> porTipo(List<AnaliseDocumento> lista) {
        return lista.stream().collect(Collectors.toMap(AnaliseDocumento::getTipo, Function.identity(), (a, b) -> b));
    }

    private DossieResponse dossie(Negociacao n, List<AnaliseDocumento> registros, Optional<Contrato> contrato) {
        Map<TipoAnalise, AnaliseDocumento> porTipo = porTipo(registros);
        List<AnaliseResponse> lista = TipoAnalise.para(n.getTipo()).stream().map(t -> {
            AnaliseDocumento a = porTipo.get(t);
            return a == null
                    ? new AnaliseResponse(t, t.descricao(), StatusAnalise.PENDENTE, null, null, null)
                    : new AnaliseResponse(t, t.descricao(), a.getStatus(), a.getObservacao(), a.getAnalisadoPor(), Fusos.local(a.getAnalisadoEm()));
        }).toList();
        int aprovadas = (int) lista.stream().filter(a -> a.status() == StatusAnalise.APROVADO).count();
        boolean vigente = contrato.map(c -> VIGENTES.contains(c.getStatus())).orElse(false);
        boolean podeEmitir = n.getStatus() == StatusNegociacao.EM_ANDAMENTO && n.getProposta() != null
                && aprovadas == lista.size() && !vigente;
        NegociacaoResumo resumo = new NegociacaoResumo(n.getId(), n.getImovel().getId(), n.getImovel().getTitulo(), n.getTipo(),
                n.getEtapa(), n.getStatus(), n.getCliente().getId(), n.getCliente().getNome(), n.getProprietario().getId(),
                n.getProprietario().getNomeRazao(), n.corretorId(), n.getCorretor() == null ? null : n.getCorretor().getNome(),
                n.getProposta() == null ? null : n.getProposta().getValor());
        return new DossieResponse(resumo, lista, aprovadas, contrato.map(c -> resposta(n, c)).orElse(null), podeEmitir);
    }

    private ContratoResponse resposta(Negociacao n, Contrato c) {
        List<AssinaturaResponse> assinaturas = List.of(
                new AssinaturaResponse(ParteContrato.CLIENTE, n.getCliente().getNome(), Fusos.local(c.getAssinaturaClienteEm())),
                new AssinaturaResponse(ParteContrato.PROPRIETARIO, n.getProprietario().getNomeRazao(), Fusos.local(c.getAssinaturaProprietarioEm())),
                new AssinaturaResponse(ParteContrato.CORRETOR, n.getCorretor() == null ? "Imob+" : n.getCorretor().getNome(),
                        Fusos.local(c.getAssinaturaCorretorEm())));
        return new ContratoResponse(c.getId(), c.getStatus(), c.getValor(), c.getDataInicio(), c.getPrazoMeses(), c.getClausulas(),
                Fusos.local(c.getCriadoEm()), assinaturas, Fusos.local(c.getAssinadoEm()), c.getMotivoCancelamento());
    }
}
