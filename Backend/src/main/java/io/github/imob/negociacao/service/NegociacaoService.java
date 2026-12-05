package io.github.imob.negociacao.service;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.repository.AtendimentoRepository;
import io.github.imob.contrato.service.ContratoService;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.imovel.service.ImovelAcesso;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.negociacao.dto.NegociacaoDtos.CancelarRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.ConcluirRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.CriarNegociacaoRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.EtapaRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.HistoricoResponse;
import io.github.imob.negociacao.dto.NegociacaoDtos.NegociacaoDetalheResponse;
import io.github.imob.negociacao.dto.NegociacaoDtos.NegociacaoResponse;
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
import io.github.imob.shared.web.ContatoWhatsapp;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.service.DadosPessoaisExportador;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class NegociacaoService implements DadosPessoaisExportador {

    private final NegociacaoRepository repository;
    private final HistoricoNegociacaoRepository historicoRepository;
    private final AtendimentoRepository atendimentoRepository;
    private final ImovelService imovelService;
    private final ImovelAcesso imovelAcesso;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;
    private final ContratoService contratoService;

    /** Manual, pelo corretor, a partir de um atendimento seu: começa em APRESENTACAO_IMOVEIS. */
    @Transactional
    public NegociacaoResponse criar(UsuarioLogado u, CriarNegociacaoRequest req) {
        Atendimento a = atendimentoRepository.findById(req.atendimentoId())
                .filter(x -> Objects.equals(x.corretorId(), u.id()) && x.getStatus() == Atendimento.Status.ATIVO)
                .orElseThrow(() -> new NaoEncontradoException("Atendimento não encontrado."));
        Imovel i = imovelService.obter(req.propertyId());
        if (!imovelAcesso.corretorVinculado(u, i)) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        if (!i.oferece(req.tipo().finalidade())) {
            throw new RegraNegocioException("IMOVEL_INDISPONIVEL", "O imóvel não é oferecido para " + req.tipo() + ".");
        }
        if (i.proprietarioId().equals(a.clienteId())) {
            throw new RegraNegocioException("IMOVEL_PROPRIO", "O cliente é o proprietário deste imóvel.");
        }
        repository.findFirstByImovelIdAndClienteIdAndTipoAndStatus(i.getId(), a.clienteId(), req.tipo(),
                StatusNegociacao.EM_ANDAMENTO).ifPresent(n -> {
            throw new ConflitoException("NEGOCIACAO_EXISTENTE",
                    "Já existe negociação em andamento deste cliente para o imóvel.");
        });
        Negociacao n = nova(i, a, req.tipo(), EtapaNegociacao.APRESENTACAO_IMOVEIS);
        n.setCliente(a.getCliente());
        repository.save(n);
        historico(n, u.id(), null, n.getEtapa(), null, StatusNegociacao.EM_ANDAMENTO,
                req.observacao() == null ? "Negociação criada pelo corretor" : req.observacao(), false);
        return resposta(n);
    }

    /**
     * Chamado na transação de aceitação da proposta (seção 4.8): cria a negociação ou
     * atualiza a existente, que passa a NEGOCIACAO_CONDICOES.
     */
    @Transactional
    public Negociacao aoAceitarProposta(Proposta p, Long autorId) {
        Negociacao n = repository.findFirstByImovelIdAndClienteIdAndTipoAndStatus(p.getImovel().getId(), p.clienteId(),
                p.getTipo(), StatusNegociacao.EM_ANDAMENTO).orElse(null);
        if (n == null) {
            Atendimento a = p.corretorId() == null ? null : atendimentoRepository
                    .findFirstByCorretorIdAndClienteIdAndStatus(p.corretorId(), p.clienteId(), Atendimento.Status.ATIVO)
                    .orElse(null);
            n = nova(p.getImovel(), a, p.getTipo(), EtapaNegociacao.NEGOCIACAO_CONDICOES);
            n.setCliente(p.getCliente());
            n.setProposta(p);
            repository.save(n);
            historico(n, autorId, null, n.getEtapa(), null, StatusNegociacao.EM_ANDAMENTO,
                    "Negociação criada pela aceitação da proposta " + p.getId(), false);
        } else {
            EtapaNegociacao anterior = n.getEtapa();
            n.setProposta(p);
            if (anterior.ordinal() < EtapaNegociacao.NEGOCIACAO_CONDICOES.ordinal()) {
                n.setEtapa(EtapaNegociacao.NEGOCIACAO_CONDICOES);
            }
            historico(n, autorId, anterior, n.getEtapa(), StatusNegociacao.EM_ANDAMENTO, StatusNegociacao.EM_ANDAMENTO,
                    "Proposta " + p.getId() + " aceita", false);
        }
        return n;
    }

    /** O corretor responsável avança uma ou mais etapas ou volta uma, com observação. */
    @Transactional
    public NegociacaoResponse mudarEtapa(UsuarioLogado u, Long id, EtapaRequest req) {
        Negociacao n = conduzivel(u, id);
        EtapaNegociacao atual = n.getEtapa();
        if (!atual.podeIrPara(req.etapa())) {
            throw new TransicaoInvalidaException(atual, req.etapa());
        }
        n.setEtapa(req.etapa());
        historico(n, u.id(), atual, req.etapa(), n.getStatus(), n.getStatus(), req.observacao(), false);
        auditoria.registrar(u.id(), "NEGOCIACAO_ETAPA", "negociacao", id, Map.of("de", atual, "para", req.etapa()));
        notificarPartes(n, "NEGOCIACAO_ETAPA", "Negociação avançou para " + req.etapa());
        return resposta(n);
    }

    @Transactional
    public void observacaoInterna(UsuarioLogado u, Long id, String observacao) {
        Negociacao n = buscar(id);
        if (!(u.admin() || Objects.equals(n.corretorId(), u.id()))) {
            throw new NaoEncontradoException("Negociação não encontrada.");
        }
        historico(n, u.id(), n.getEtapa(), n.getEtapa(), n.getStatus(), n.getStatus(), observacao, true);
    }

    /**
     * EM_ANDAMENTO → CONCLUIDA: etapa DOCUMENTACAO, proposta aceita, contrato assinado e valor final.
     * Marca a finalidade como VENDIDO ou ALUGADO, encerra as suspensas e cancela visitas futuras.
     */
    @Transactional
    public NegociacaoResponse concluir(UsuarioLogado u, Long id, ConcluirRequest req) {
        Negociacao n = conduzivel(u, id);
        if (n.getEtapa() != EtapaNegociacao.DOCUMENTACAO) {
            throw new RegraNegocioException("ETAPA_INVALIDA", "A negociação precisa estar na etapa DOCUMENTACAO.");
        }
        if (n.getProposta() == null) {
            throw new RegraNegocioException("SEM_PROPOSTA_ACEITA", "Vincule uma proposta aceita antes de concluir.");
        }
        if (!contratoService.assinado(id)) {
            throw new RegraNegocioException("CONTRATO_NAO_ASSINADO",
                    "O contrato precisa estar assinado por cliente, proprietário e corretor antes de concluir.");
        }
        Finalidade finalidade = n.getTipo().finalidade();
        Imovel imovel = imovelService.obterParaAtualizar(n.getImovel().getId());
        imovel.mudarDisponibilidade(finalidade,
                finalidade == Finalidade.VENDA ? StatusDisponibilidade.VENDIDO : StatusDisponibilidade.ALUGADO);
        n.setStatus(StatusNegociacao.CONCLUIDA);
        n.setValorFinal(req.valorFinal());
        n.setConclusao(Instant.now());
        historico(n, u.id(), n.getEtapa(), n.getEtapa(), StatusNegociacao.EM_ANDAMENTO, StatusNegociacao.CONCLUIDA,
                req.observacao() == null ? "Negociação concluída" : req.observacao(), false);
        eventos.publishEvent(new NegociacaoEventos.Concluida(n.getId(), imovel.getId(), finalidade, n.getProposta().getId()));
        auditoria.registrar(u.id(), "NEGOCIACAO_CONCLUIDA", "negociacao", id, Map.of("valorFinal", req.valorFinal()));
        notificarPartes(n, "NEGOCIACAO_CONCLUIDA", "Negociação concluída");
        return resposta(n);
    }

    /** EM_ANDAMENTO → CANCELADA: devolve a finalidade para DISPONIVEL e reativa as suspensas. */
    @Transactional
    public NegociacaoResponse cancelar(UsuarioLogado u, Long id, CancelarRequest req) {
        Negociacao n = conduzivel(u, id);
        Finalidade finalidade = n.getTipo().finalidade();
        if (n.getProposta() != null) {
            Imovel imovel = imovelService.obterParaAtualizar(n.getImovel().getId());
            if (imovel.disponibilidade(finalidade) == StatusDisponibilidade.EM_NEGOCIACAO) {
                imovel.mudarDisponibilidade(finalidade, StatusDisponibilidade.DISPONIVEL);
            }
        }
        n.setStatus(StatusNegociacao.CANCELADA);
        n.setConclusao(Instant.now());
        historico(n, u.id(), n.getEtapa(), n.getEtapa(), StatusNegociacao.EM_ANDAMENTO, StatusNegociacao.CANCELADA,
                req.motivo(), false);
        eventos.publishEvent(new NegociacaoEventos.Cancelada(n.getId(), n.getImovel().getId(), finalidade,
                n.getProposta() == null ? null : n.getProposta().getId()));
        auditoria.registrar(u.id(), "NEGOCIACAO_CANCELADA", "negociacao", id, Map.of("motivo", req.motivo()));
        notificarPartes(n, "NEGOCIACAO_CANCELADA", "Negociação cancelada");
        return resposta(n);
    }

    @Transactional(readOnly = true)
    public PageResponse<NegociacaoResponse> listar(UsuarioLogado u, StatusNegociacao status, Pageable pageable) {
        Long corretorId = null;
        Long parteId = null;
        if (!u.admin()) {
            if (u.corretor()) {
                corretorId = u.id();
            } else {
                parteId = u.id();
            }
        }
        return PageResponse.of(repository.buscar(corretorId, parteId, status, pageable), this::resposta);
    }

    /** Observações internas só para corretor e admin. */
    @Transactional(readOnly = true)
    public NegociacaoDetalheResponse detalhe(UsuarioLogado u, Long id) {
        Negociacao n = buscar(id);
        boolean equipe = u.admin() || Objects.equals(n.corretorId(), u.id());
        if (!equipe && !n.parte(u.id())) {
            throw new NaoEncontradoException("Negociação não encontrada.");
        }
        List<HistoricoNegociacao> historico = equipe
                ? historicoRepository.findByNegociacaoIdOrderByDataAscIdAsc(id)
                : historicoRepository.findByNegociacaoIdAndInternaFalseOrderByDataAscIdAsc(id);
        return new NegociacaoDetalheResponse(resposta(n), historico.stream().map(h -> new HistoricoResponse(
                h.getAutorId(), h.getEtapaDe(), h.getEtapaPara(), h.getStatusDe(), h.getStatusPara(), h.getObservacao(),
                h.isInterna(), Fusos.local(h.getData()))).toList());
    }

    /**
     * Contatos para conversa no WhatsApp, a partir das partes gravadas na negociação: o corretor
     * responsável fala com o cliente e o proprietário; cliente e proprietário falam com o corretor.
     * O proprietário não recebe o contato do cliente (RN22 continua valendo).
     */
    @Transactional(readOnly = true)
    public List<ContatoWhatsapp> contatos(UsuarioLogado u, Long id) {
        Negociacao n = buscar(id);
        String mensagem = "Olá! Falo pelo Imob+ sobre a negociação do imóvel \"" + n.getImovel().getTitulo() + "\".";
        if (u.corretor() && Objects.equals(n.corretorId(), u.id())) {
            return List.of(
                    ContatoWhatsapp.de(Papel.CLIENTE, n.getCliente().getNome(), n.getCliente().getTelefone(), mensagem),
                    ContatoWhatsapp.de(Papel.PROPRIETARIO, n.getProprietario().getNomeRazao(),
                            n.getProprietario().getTelefone(), mensagem));
        }
        if (n.parte(u.id())) {
            Corretor c = n.getCorretor();
            return List.of(c == null ? ContatoWhatsapp.naoAssociado(Papel.CORRETOR)
                    : ContatoWhatsapp.de(Papel.CORRETOR, c.getNome(), c.getTelefone(), mensagem));
        }
        if (u.admin()) {
            throw new AcessoNegadoException("O contato pelo WhatsApp é só entre as partes e o corretor responsável.");
        }
        throw new NaoEncontradoException("Negociação não encontrada.");
    }

    /** RN28: exclusão de conta não é permitida com negociação em andamento. */
    @EventListener
    public void aoSolicitarAnonimizacao(ContaEventos.AnonimizacaoSolicitada e) {
        if (repository.existeEmAndamentoComParte(e.usuarioId())) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Não é possível excluir a conta com negociação em andamento.");
        }
    }

    @Override
    public String secao() {
        return "negociacoes";
    }

    @Override
    @Transactional(readOnly = true)
    public Object exportar(Long usuarioId) {
        return repository.findByClienteId(usuarioId).stream().map(n -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", n.getId());
            m.put("imovelId", n.getImovel().getId());
            m.put("status", n.getStatus());
            m.put("etapa", n.getEtapa());
            m.put("valorFinal", n.getValorFinal());
            return m;
        }).toList();
    }

    private Negociacao nova(Imovel i, Atendimento a, Proposta.Tipo tipo, EtapaNegociacao etapa) {
        Negociacao n = new Negociacao();
        n.setImovel(i);
        n.setProprietario(i.getProprietario());
        n.setCorretor(i.getCorretor());
        n.setAtendimento(a);
        n.setTipo(tipo);
        n.setEtapa(etapa);
        n.setInicio(Instant.now());
        return n;
    }

    /** Só o corretor responsável ou o admin conduzem; a negociação precisa estar em andamento. */
    private Negociacao conduzivel(UsuarioLogado u, Long id) {
        Negociacao n = buscar(id);
        if (!(u.admin() || Objects.equals(n.corretorId(), u.id()))) {
            if (n.parte(u.id())) {
                throw new AcessoNegadoException("Só o corretor responsável ou o admin conduzem a negociação.");
            }
            throw new NaoEncontradoException("Negociação não encontrada.");
        }
        if (n.getStatus() != StatusNegociacao.EM_ANDAMENTO) {
            throw new TransicaoInvalidaException("A negociação já foi " + n.getStatus().name().toLowerCase() + ".");
        }
        return n;
    }

    private Negociacao buscar(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Negociação não encontrada."));
    }

    private void historico(Negociacao n, Long autorId, EtapaNegociacao etapaDe, EtapaNegociacao etapaPara,
                           StatusNegociacao statusDe, StatusNegociacao statusPara, String observacao, boolean interna) {
        historicoRepository.save(new HistoricoNegociacao(n.getId(), autorId, etapaDe, etapaPara, statusDe, statusPara,
                observacao, interna));
    }

    private void notificarPartes(Negociacao n, String tipo, String titulo) {
        for (Long destino : List.of(n.getCliente().getId(), n.getProprietario().getId())) {
            eventos.publishEvent(new NotificacaoEvento(destino, tipo, titulo,
                    "Imóvel \"" + n.getImovel().getTitulo() + "\".", "negociacao", n.getId()));
        }
    }

    private NegociacaoResponse resposta(Negociacao n) {
        return new NegociacaoResponse(n.getId(), n.getImovel().getId(), n.getImovel().getTitulo(), n.getCliente().getId(),
                n.getCliente().getNome(), n.getProprietario().getId(), n.getProprietario().getNomeRazao(), n.corretorId(),
                n.getCorretor() == null ? null : n.getCorretor().getNome(),
                n.getProposta() == null ? null : n.getProposta().getId(), n.getTipo(), n.getEtapa(), n.getStatus(),
                n.getValorFinal(), Fusos.local(n.getInicio()), Fusos.local(n.getConclusao()), n.getVersion());
    }
}
