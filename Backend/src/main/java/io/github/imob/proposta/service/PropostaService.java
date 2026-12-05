package io.github.imob.proposta.service;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.service.AtendimentoService;
import io.github.imob.catalogo.service.ParametroService;
import io.github.imob.cliente.model.Cliente;
import io.github.imob.cliente.service.ClienteService;
import io.github.imob.imovel.event.ImovelEventos;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.imovel.service.ImovelAcesso;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.negociacao.event.NegociacaoEventos;
import io.github.imob.negociacao.service.NegociacaoService;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.proposta.dto.PropostaDtos.ClienteContato;
import io.github.imob.proposta.dto.PropostaDtos.ContrapropostaRequest;
import io.github.imob.proposta.dto.PropostaDtos.HistoricoResponse;
import io.github.imob.proposta.dto.PropostaDtos.PropostaDetalheResponse;
import io.github.imob.proposta.dto.PropostaDtos.PropostaRequest;
import io.github.imob.proposta.dto.PropostaDtos.PropostaResponse;
import io.github.imob.proposta.model.HistoricoProposta;
import io.github.imob.proposta.model.Proposta;
import io.github.imob.proposta.model.StatusProposta;
import io.github.imob.proposta.repository.HistoricoPropostaRepository;
import io.github.imob.proposta.repository.PropostaRepository;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.AcessoNegadoException;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.exception.TransicaoInvalidaException;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.service.DadosPessoaisExportador;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class PropostaService implements DadosPessoaisExportador {

    private final PropostaRepository repository;
    private final HistoricoPropostaRepository historicoRepository;
    private final ClienteService clienteService;
    private final ImovelService imovelService;
    private final ImovelAcesso imovelAcesso;
    private final AtendimentoService atendimentoService;
    private final NegociacaoService negociacaoService;
    private final ParametroService parametros;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;

    /**
     * Cliente envia; corretor registra proposta externa para cliente vinculado. Exige
     * CPF do cliente e finalidade disponível; 1 em andamento por imóvel e tipo (RN14, RN15).
     */
    @Transactional
    public PropostaResponse enviar(UsuarioLogado u, PropostaRequest req) {
        Imovel imovel = imovelService.obter(req.propertyId());
        Proposta.Origem origem;
        Long clienteId;
        if (u.corretor()) {
            if (req.clientId() == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe o cliente da proposta (clientId).");
            }
            atendimentoService.exigirVinculo(u.id(), req.clientId());
            if (!imovelAcesso.corretorVinculado(u, imovel)) {
                throw new AcessoNegadoException("O corretor registra propostas só nos imóveis dos quais é responsável.");
            }
            clienteId = req.clientId();
            origem = Proposta.Origem.EXTERNA;
        } else if (u.cliente()) {
            clienteId = u.id();
            origem = Proposta.Origem.PLATAFORMA;
        } else {
            throw new AcessoNegadoException("Só cliente ou corretor enviam propostas.");
        }
        Cliente cliente = clienteService.obter(clienteId);
        validarEnvio(imovel, cliente, req.tipo());

        Atendimento atendimento = atendimentoService.garantir(clienteId, imovel.corretorId(), Atendimento.Origem.PROPOSTA);
        Proposta p = new Proposta();
        p.setCliente(cliente);
        p.setImovel(imovel);
        p.setProprietario(imovel.getProprietario());
        p.setCorretor(atendimento.getCorretor());
        p.setAutor(Proposta.Autor.CLIENTE);
        p.setOrigem(origem);
        p.setTipo(req.tipo());
        p.setValor(req.valor());
        p.setCondicoes(req.condicoes());
        p.setFormaPagamento(req.formaPagamento());
        p.setValidade(validade(req.validadeDias()));
        p.setStatus(StatusProposta.ENVIADA);
        repository.save(p);
        historico(p, null, StatusProposta.ENVIADA, u.id(), null);

        if (imovel.corretorId() == null) {
            // Sem corretor no imóvel, vai direto para análise do proprietário.
            mudar(p, StatusProposta.EM_ANALISE, null, "Imóvel sem corretor responsável");
            notificar(p, p.proprietarioId(), "PROPOSTA_RECEBIDA", "Nova proposta para o seu imóvel");
        } else if (!imovel.corretorId().equals(u.id())) {
            notificar(p, imovel.corretorId(), "PROPOSTA_RECEBIDA", "Nova proposta para encaminhar");
        }
        return resposta(p, u);
    }

    private void validarEnvio(Imovel imovel, Cliente cliente, Proposta.Tipo tipo) {
        if (cliente.getCpf() == null) {
            throw new RegraNegocioException("CPF_OBRIGATORIO", "Cadastre o CPF do cliente para enviar proposta.");
        }
        if (imovel.proprietarioId().equals(cliente.getId())) {
            throw new RegraNegocioException("IMOVEL_PROPRIO", "Não é possível propor para um imóvel do qual é proprietário.");
        }
        if (!imovel.disponivelPara(tipo.finalidade())) {
            throw new RegraNegocioException("IMOVEL_INDISPONIVEL", "O imóvel não está disponível para " + tipo + ".");
        }
        if (repository.existsByClienteIdAndImovelIdAndTipoAndStatusIn(cliente.getId(), imovel.getId(), tipo,
                StatusProposta.EM_ANDAMENTO)) {
            throw new ConflitoException("PROPOSTA_EM_ANDAMENTO",
                    "Já existe uma proposta em andamento deste cliente para o imóvel e tipo.");
        }
    }

    private Instant validade(Integer dias) {
        int d = dias != null ? dias : parametros.inteiro(ParametroService.PROPOSTA_VALIDADE_PADRAO_DIAS);
        return Instant.now().plus(Duration.ofDays(d));
    }

    /** ENVIADA → EM_ANALISE pelo corretor vinculado ou admin; notifica o proprietário. */
    @Transactional
    public PropostaResponse encaminhar(UsuarioLogado u, Long id) {
        Proposta p = buscar(id);
        if (!(u.admin() || imovelAcesso.corretorVinculado(u, p.getImovel()))) {
            throw new NaoEncontradoException("Proposta não encontrada.");
        }
        mudar(p, StatusProposta.EM_ANALISE, u.id(), null);
        notificar(p, p.proprietarioId(), "PROPOSTA_RECEBIDA", "Nova proposta para o seu imóvel");
        return resposta(p, u);
    }

    /**
     * Aceitação transacional com lock pessimista no imóvel: confere a disponibilidade, marca
     * ACEITA, põe a finalidade EM_NEGOCIACAO, cria ou atualiza a negociação e suspende as
     * outras propostas em andamento do mesmo imóvel e tipo (seção 4.8, RN18, RN26).
     */
    @Transactional
    public PropostaResponse aceitar(UsuarioLogado u, Long id, String justificativa) {
        Proposta p = buscar(id);
        exigirDecisor(u, p);
        Imovel imovel = imovelService.obterParaAtualizar(p.getImovel().getId());
        Finalidade finalidade = p.getTipo().finalidade();
        if (!imovel.disponivelPara(finalidade)) {
            throw new ConflitoException("IMOVEL_INDISPONIVEL", "O imóvel não está mais disponível para " + p.getTipo() + ".");
        }
        mudar(p, StatusProposta.ACEITA, u.id(), justificativa);
        imovel.mudarDisponibilidade(finalidade, StatusDisponibilidade.EM_NEGOCIACAO);
        for (Proposta outra : repository.findByImovelIdAndTipoAndStatusIn(imovel.getId(), p.getTipo(),
                StatusProposta.ABERTAS)) {
            if (!outra.getId().equals(p.getId())) {
                mudar(outra, StatusProposta.SUSPENSA, null, "Outra proposta do mesmo imóvel e tipo foi aceita");
                notificar(outra, outra.clienteId(), "PROPOSTA_SUSPENSA", "Sua proposta foi suspensa");
            }
        }
        negociacaoService.aoAceitarProposta(p, u.id());
        auditoria.registrar(u.id(), "PROPOSTA_ACEITA", "proposta", id, Map.of("valor", p.getValor()));
        Long outraParte = p.getAutor() == Proposta.Autor.CLIENTE ? p.clienteId() : p.proprietarioId();
        notificar(p, outraParte, "PROPOSTA_ACEITA", "Proposta aceita");
        if (p.corretorId() != null) {
            notificar(p, p.corretorId(), "PROPOSTA_ACEITA", "Proposta aceita: conduza a negociação");
        }
        return resposta(p, u);
    }

    @Transactional
    public PropostaResponse rejeitar(UsuarioLogado u, Long id, String justificativa) {
        Proposta p = buscar(id);
        exigirDecisor(u, p);
        mudar(p, StatusProposta.REJEITADA, u.id(), justificativa);
        auditoria.registrar(u.id(), "PROPOSTA_REJEITADA", "proposta", id, null);
        Long outraParte = p.getAutor() == Proposta.Autor.CLIENTE ? p.clienteId() : p.proprietarioId();
        notificar(p, outraParte, "PROPOSTA_REJEITADA", "Proposta rejeitada");
        return resposta(p, u);
    }

    /**
     * Contraproposta: nova proposta ligada à original, com autor invertido, em EM_ANALISE para
     * a outra parte decidir; a original passa a CONTRAPROPOSTA.
     */
    @Transactional
    public PropostaResponse contrapropor(UsuarioLogado u, Long id, ContrapropostaRequest req) {
        Proposta original = buscar(id);
        exigirDecisor(u, original);
        if (!original.getImovel().disponivelPara(original.getTipo().finalidade())) {
            throw new RegraNegocioException("IMOVEL_INDISPONIVEL", "O imóvel não está disponível.");
        }
        mudar(original, StatusProposta.CONTRAPROPOSTA, u.id(), null);
        Proposta nova = new Proposta();
        nova.setCliente(original.getCliente());
        nova.setImovel(original.getImovel());
        nova.setProprietario(original.getProprietario());
        nova.setCorretor(original.getCorretor());
        nova.setPropostaOrigem(original);
        nova.setAutor(original.getAutor() == Proposta.Autor.CLIENTE ? Proposta.Autor.PROPRIETARIO : Proposta.Autor.CLIENTE);
        nova.setOrigem(Proposta.Origem.PLATAFORMA);
        nova.setTipo(original.getTipo());
        nova.setValor(req.valor());
        nova.setCondicoes(req.condicoes());
        nova.setFormaPagamento(req.formaPagamento());
        nova.setValidade(validade(req.validadeDias()));
        nova.setStatus(StatusProposta.EM_ANALISE);
        repository.save(nova);
        historico(nova, null, StatusProposta.EM_ANALISE, u.id(), "Contraproposta da proposta " + original.getId());
        auditoria.registrar(u.id(), "CONTRAPROPOSTA", "proposta", nova.getId(),
                Map.of("origem", original.getId(), "valor", req.valor()));
        Long destino = nova.getAutor() == Proposta.Autor.PROPRIETARIO ? nova.clienteId() : nova.proprietarioId();
        notificar(nova, destino, "CONTRAPROPOSTA", "Você recebeu uma contraproposta");
        return resposta(nova, u);
    }

    /** O cliente retira a própria proposta enquanto ENVIADA ou EM_ANALISE. */
    @Transactional
    public PropostaResponse retirar(UsuarioLogado u, Long id) {
        Proposta p = buscar(id);
        if (!u.id().equals(p.clienteId())) {
            throw new NaoEncontradoException("Proposta não encontrada.");
        }
        if (p.getAutor() != Proposta.Autor.CLIENTE) {
            throw new RegraNegocioException("TRANSICAO_INVALIDA", "Para recusar uma contraproposta, use rejeitar.");
        }
        mudar(p, StatusProposta.RETIRADA, u.id(), null);
        notificar(p, p.corretorId() != null ? p.corretorId() : p.proprietarioId(), "PROPOSTA_RETIRADA",
                "Proposta retirada pelo cliente");
        return resposta(p, u);
    }

    /**
     * Quem decide: o proprietário, nas propostas do cliente; o cliente, nas contrapropostas
     * do proprietário. Nunca o corretor ou o admin pelo proprietário.
     */
    private void exigirDecisor(UsuarioLogado u, Proposta p) {
        boolean podeDecidir = p.getAutor() == Proposta.Autor.CLIENTE
                ? u.proprietario() && u.id().equals(p.proprietarioId())
                : u.cliente() && u.id().equals(p.clienteId());
        if (!podeDecidir) {
            if (u.admin() || imovelAcesso.corretorVinculado(u, p.getImovel())) {
                throw new AcessoNegadoException("Só a parte destinatária decide a proposta.");
            }
            throw new NaoEncontradoException("Proposta não encontrada.");
        }
        if (p.getStatus() != StatusProposta.EM_ANALISE) {
            throw new TransicaoInvalidaException(
                    "A proposta precisa estar EM_ANALISE para ser decidida (status atual: " + p.getStatus() + ").");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<PropostaResponse> listar(UsuarioLogado u, Long imovelId, StatusProposta status, Pageable pageable) {
        // Corretor: as do seu atendimento ou imóvel. Cliente e/ou proprietário: as em que é parte.
        Long corretorId = !u.admin() && u.corretor() ? u.id() : null;
        Long parteId = !u.admin() && !u.corretor() ? u.id() : null;
        return PageResponse.of(repository.buscar(parteId, corretorId, imovelId, status, pageable), p -> resposta(p, u));
    }

    @Transactional(readOnly = true)
    public PropostaDetalheResponse detalhe(UsuarioLogado u, Long id) {
        Proposta p = buscar(id);
        boolean permitido = u.admin() || u.id().equals(p.clienteId()) || u.id().equals(p.proprietarioId())
                || u.id().equals(p.corretorId()) || imovelAcesso.corretorVinculado(u, p.getImovel());
        if (!permitido) {
            throw new NaoEncontradoException("Proposta não encontrada.");
        }
        List<HistoricoResponse> historico = historicoRepository.findByPropostaIdOrderByDataAscIdAsc(id).stream()
                .map(h -> new HistoricoResponse(h.getStatusDe(), h.getStatusPara(), h.getAutorId(), h.getJustificativa(),
                        Fusos.local(h.getData()))).toList();
        return new PropostaDetalheResponse(resposta(p, u), historico, cadeia(p).stream().map(x -> resposta(x, u)).toList());
    }

    /** Da proposta original até a contraproposta mais recente. */
    private List<Proposta> cadeia(Proposta p) {
        List<Proposta> anteriores = new ArrayList<>();
        for (Proposta atual = p.getPropostaOrigem(); atual != null; atual = atual.getPropostaOrigem()) {
            anteriores.add(atual);
        }
        Collections.reverse(anteriores);
        List<Proposta> cadeia = new ArrayList<>(anteriores);
        cadeia.add(p);
        Proposta atual = p;
        while (true) {
            List<Proposta> filhas = repository.findByPropostaOrigemId(atual.getId());
            if (filhas.isEmpty()) {
                break;
            }
            atual = filhas.getFirst();
            cadeia.add(atual);
        }
        return cadeia;
    }

    /** Job a cada 15 minutos: ENVIADA ou EM_ANALISE com validade vencida → EXPIRADA. */
    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT1M")
    @Transactional
    public void expirarVencidas() {
        List<Proposta> vencidas = repository.findByStatusInAndValidadeBefore(StatusProposta.ABERTAS, Instant.now());
        for (Proposta p : vencidas) {
            mudar(p, StatusProposta.EXPIRADA, null, "Validade vencida");
            notificar(p, p.clienteId(), "PROPOSTA_EXPIRADA", "Proposta expirada");
        }
        if (!vencidas.isEmpty()) {
            log.info("{} propostas expiradas", vencidas.size());
        }
    }

    /** Imóvel retirado (ou finalidade fechada fora da plataforma): expira as propostas abertas. */
    @EventListener
    @Transactional
    public void aoSairDePublicacao(ImovelEventos.ImovelSaiuDePublicacao e) {
        List<Proposta> abertas = e.finalidade() == null
                ? repository.findByImovelIdAndStatusIn(e.imovelId(), StatusProposta.ABERTAS)
                : repository.findByImovelIdAndTipoAndStatusIn(e.imovelId(), tipo(e.finalidade()), StatusProposta.ABERTAS);
        for (Proposta p : abertas) {
            mudar(p, StatusProposta.EXPIRADA, null, e.motivo());
            notificar(p, p.clienteId(), "PROPOSTA_EXPIRADA", "Proposta encerrada: imóvel retirado");
        }
    }

    /** Negociação concluída: as suspensas do mesmo imóvel e tipo ficam ENCERRADA. */
    @EventListener
    @Transactional
    public void aoConcluirNegociacao(NegociacaoEventos.Concluida e) {
        for (Proposta p : repository.findByImovelIdAndTipoAndStatusIn(e.imovelId(), tipo(e.finalidade()),
                EnumSet.of(StatusProposta.SUSPENSA))) {
            mudar(p, StatusProposta.ENCERRADA, null, "Negociação concluída com outra proposta");
            notificar(p, p.clienteId(), "PROPOSTA_ENCERRADA", "Proposta encerrada: imóvel negociado");
        }
    }

    /**
     * Negociação cancelada: a aceita fica ENCERRADA e as suspensas voltam para EM_ANALISE, se a
     * finalidade voltou a ficar disponível; senão (imóvel fora de publicação) são encerradas.
     */
    @EventListener
    @Transactional
    public void aoCancelarNegociacao(NegociacaoEventos.Cancelada e) {
        if (e.propostaAceitaId() != null) {
            repository.findById(e.propostaAceitaId())
                    .filter(p -> p.getStatus() == StatusProposta.ACEITA)
                    .ifPresent(p -> mudar(p, StatusProposta.ENCERRADA, null, "Negociação cancelada"));
        }
        List<Proposta> suspensas = repository.findByImovelIdAndTipoAndStatusIn(e.imovelId(), tipo(e.finalidade()),
                EnumSet.of(StatusProposta.SUSPENSA));
        if (suspensas.isEmpty()) {
            return;
        }
        boolean disponivel = imovelService.obter(e.imovelId()).disponivelPara(e.finalidade());
        for (Proposta p : suspensas) {
            if (disponivel) {
                mudar(p, StatusProposta.EM_ANALISE, null, "Negociação cancelada: proposta reativada");
                notificar(p, p.clienteId(), "PROPOSTA_REATIVADA", "Sua proposta voltou para análise");
            } else {
                mudar(p, StatusProposta.ENCERRADA, null, "Negociação cancelada: imóvel indisponível");
                notificar(p, p.clienteId(), "PROPOSTA_ENCERRADA", "Proposta encerrada: imóvel indisponível");
            }
        }
    }

    private static Proposta.Tipo tipo(Finalidade f) {
        return f == Finalidade.VENDA ? Proposta.Tipo.COMPRA : Proposta.Tipo.ALUGUEL;
    }

    /** Toda mudança de status passa pela máquina e gera histórico (RN17). */
    private void mudar(Proposta p, StatusProposta destino, Long autorId, String justificativa) {
        StatusProposta anterior = p.mudar(destino);
        if (justificativa != null && autorId != null) {
            p.setJustificativa(justificativa);
        }
        historico(p, anterior, destino, autorId, justificativa);
    }

    private void historico(Proposta p, StatusProposta de, StatusProposta para, Long autorId, String justificativa) {
        historicoRepository.save(new HistoricoProposta(p.getId(), de, para, autorId, justificativa));
    }

    private Proposta buscar(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Proposta não encontrada."));
    }

    private void notificar(Proposta p, Long destino, String tipo, String titulo) {
        if (destino == null) {
            return;
        }
        eventos.publishEvent(new NotificacaoEvento(destino, tipo, titulo,
                "Imóvel \"" + p.getImovel().getTitulo() + "\" — " + p.getTipo() + " por R$ " + p.getValor() + ".",
                "proposta", p.getId()));
    }

    /**
     * O proprietário vê só o nome do cliente e o conteúdo; o contato aparece depois que ele
     * aceita uma proposta do cliente (RN22). Corretor vinculado e admin veem o contato.
     */
    private PropostaResponse resposta(Proposta p, UsuarioLogado u) {
        boolean contato = u != null && (u.admin() || Objects.equals(u.id(), p.clienteId())
                || Objects.equals(u.id(), p.corretorId())
                || (Objects.equals(u.id(), p.proprietarioId()) && p.getStatus() == StatusProposta.ACEITA));
        ClienteContato cc = contato
                ? new ClienteContato(p.getCliente().getUsuario().getEmail(), p.getCliente().getTelefone()) : null;
        return new PropostaResponse(p.getId(), p.getImovel().getId(), p.getImovel().getTitulo(), p.clienteId(),
                p.getCliente().getNome(), cc, p.proprietarioId(), p.corretorId(),
                p.getPropostaOrigem() == null ? null : p.getPropostaOrigem().getId(), p.getAutor(), p.getOrigem(),
                p.getTipo(), p.getValor(), p.getCondicoes(), p.getFormaPagamento(), Fusos.local(p.getValidade()),
                p.getStatus(), p.getJustificativa(), Fusos.local(p.getCriadoEm()), p.getVersion());
    }

    @Override
    public String secao() {
        return "propostas";
    }

    @Override
    @Transactional(readOnly = true)
    public Object exportar(Long usuarioId) {
        return repository.findByClienteId(usuarioId).stream().map(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", p.getId());
            m.put("imovelId", p.getImovel().getId());
            m.put("tipo", p.getTipo());
            m.put("valor", p.getValor());
            m.put("status", p.getStatus());
            return m;
        }).toList();
    }
}
