package io.github.imob.mensagem.service;

import io.github.imob.atendimento.event.AtendimentoEventos;
import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.service.AtendimentoService;
import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.mensagem.dto.MensagemDtos.ConversaResponse;
import io.github.imob.mensagem.dto.MensagemDtos.IniciarConversaRequest;
import io.github.imob.mensagem.dto.MensagemDtos.MensagemResponse;
import io.github.imob.mensagem.model.Conversa;
import io.github.imob.mensagem.model.Mensagem;
import io.github.imob.mensagem.repository.ConversaRepository;
import io.github.imob.mensagem.repository.MensagemRepository;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Conversas e mensagens (seção 4.6). Só participantes leem e enviam; o admin lê para
 * auditoria. Sem corretor atribuído, o cliente envia e as mensagens aguardam.
 */
@Service
@RequiredArgsConstructor
public class MensagemService {

    private final ConversaRepository conversaRepository;
    private final MensagemRepository mensagemRepository;
    private final ClienteService clienteService;
    private final CorretorService corretorService;
    private final ImovelService imovelService;
    private final AtendimentoService atendimentoService;
    private final ApplicationEventPublisher eventos;

    @Transactional(readOnly = true)
    public PageResponse<ConversaResponse> listar(UsuarioLogado u, Pageable pageable) {
        var pagina = u.corretor()
                ? conversaRepository.findByCorretorId(u.id(), pageable)
                : conversaRepository.findByClienteId(u.id(), pageable);
        return PageResponse.of(pagina, c -> resposta(c, u.id()));
    }

    /** Uma conversa aberta por par cliente + imóvel; iniciar de novo devolve a existente. */
    @Transactional
    public ConversaResponse iniciar(UsuarioLogado u, IniciarConversaRequest req) {
        if (u.corretor()) {
            return iniciarPeloCorretor(u.id(), req);
        }
        if (!u.cliente()) {
            throw new RegraNegocioException("ACESSO_NEGADO", "Só cliente ou corretor iniciam conversas.");
        }
        if (req.propertyId() == null) {
            throw new RegraNegocioException("VALIDACAO", "Informe o imóvel da conversa (propertyId).");
        }
        var existente = conversaRepository.findFirstByClienteIdAndImovelIdAndStatus(u.id(), req.propertyId(),
                Conversa.Status.ABERTA);
        if (existente.isPresent()) {
            return resposta(existente.get(), u.id());
        }
        Imovel imovel = imovelService.obter(req.propertyId());
        if (!imovel.publicado()) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        if (imovel.proprietarioId().equals(u.id())) {
            throw new RegraNegocioException("IMOVEL_PROPRIO", "Você não pode iniciar conversa sobre um imóvel seu.");
        }
        Atendimento a = atendimentoService.garantir(u.id(), imovel.corretorId(), Atendimento.Origem.CONVERSA);
        Conversa c = new Conversa();
        c.setCliente(clienteService.obter(u.id()));
        c.setCorretor(a.getCorretor());
        c.setImovel(imovel);
        c.setAtendimento(a);
        return resposta(conversaRepository.save(c), u.id());
    }

    private ConversaResponse iniciarPeloCorretor(Long corretorId, IniciarConversaRequest req) {
        if (req.clientId() == null) {
            throw new RegraNegocioException("VALIDACAO", "Informe o cliente da conversa (clientId).");
        }
        atendimentoService.exigirVinculo(corretorId, req.clientId());
        if (req.propertyId() != null) {
            var existente = conversaRepository.findFirstByClienteIdAndCorretorIdAndImovelIdAndStatus(req.clientId(),
                    corretorId, req.propertyId(), Conversa.Status.ABERTA);
            if (existente.isPresent()) {
                return resposta(existente.get(), corretorId);
            }
        } else {
            var existente = conversaRepository.findFirstByClienteIdAndCorretorIdAndImovelIsNullAndStatus(
                    req.clientId(), corretorId, Conversa.Status.ABERTA);
            if (existente.isPresent()) {
                return resposta(existente.get(), corretorId);
            }
        }
        Atendimento a = atendimentoService.garantir(req.clientId(), corretorId, Atendimento.Origem.CONVERSA);
        Conversa c = new Conversa();
        c.setCliente(clienteService.obter(req.clientId()));
        c.setCorretor(corretorService.obter(corretorId));
        c.setImovel(req.propertyId() == null ? null : imovelService.obter(req.propertyId()));
        c.setAtendimento(a);
        return resposta(conversaRepository.save(c), corretorId);
    }

    /** Mensagens paginadas (mais recentes primeiro) ou, com {@code after}, as posteriores a um id. */
    @Transactional(readOnly = true)
    public List<MensagemResponse> mensagens(UsuarioLogado u, Long conversaId, Long apos, Pageable pageable) {
        Conversa c = leitura(u, conversaId);
        if (apos != null) {
            return mensagemRepository.findTop100ByConversaIdAndIdGreaterThanOrderByIdAsc(c.getId(), apos)
                    .stream().map(this::resposta).toList();
        }
        Pageable ordenado = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("id").descending());
        return mensagemRepository.findByConversaId(c.getId(), ordenado).map(this::resposta).getContent();
    }

    @Transactional
    public MensagemResponse enviar(UsuarioLogado u, Long conversaId, String conteudo) {
        Conversa c = participante(u, conversaId);
        Mensagem m = mensagemRepository.save(new Mensagem(c, u.id(), conteudo.strip()));
        c.setUltimaMensagemEm(m.getEnviadaEm());
        c.setStatus(Conversa.Status.ABERTA);
        Long destino = u.id().equals(c.clienteId()) ? c.corretorId() : c.clienteId();
        if (destino != null) {
            eventos.publishEvent(new NotificacaoEvento(destino, "NOVA_MENSAGEM", "Nova mensagem",
                    "Você recebeu uma nova mensagem.", "conversa", c.getId()));
        }
        return resposta(m);
    }

    @Transactional
    public void marcarLidas(UsuarioLogado u, Long conversaId) {
        Conversa c = participante(u, conversaId);
        mensagemRepository.marcarLidas(c.getId(), u.id(), Instant.now());
    }

    @Transactional
    public void arquivar(UsuarioLogado u, Long conversaId) {
        participante(u, conversaId).setStatus(Conversa.Status.ARQUIVADA);
    }

    /** Ao atribuir corretor ao atendimento, ele passa a ver o histórico completo. */
    @EventListener
    @Transactional
    public void aoAtribuirCorretor(AtendimentoEventos.CorretorAtribuido evento) {
        var corretor = corretorService.obter(evento.corretorId());
        conversaRepository.findByAtendimentoId(evento.atendimentoId()).forEach(c -> c.setCorretor(corretor));
    }

    private Conversa participante(UsuarioLogado u, Long id) {
        Conversa c = conversaRepository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (!c.participante(u.id())) {
            throw new NaoEncontradoException("Conversa não encontrada.");
        }
        return c;
    }

    private Conversa leitura(UsuarioLogado u, Long id) {
        Conversa c = conversaRepository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (!u.admin() && !c.participante(u.id())) {
            throw new NaoEncontradoException("Conversa não encontrada.");
        }
        return c;
    }

    private ConversaResponse resposta(Conversa c, Long usuarioId) {
        return new ConversaResponse(c.getId(), c.clienteId(), c.getCliente().getNome(), c.corretorId(),
                c.getCorretor() == null ? null : c.getCorretor().getNome(),
                c.getImovel() == null ? null : c.getImovel().getId(),
                c.getImovel() == null ? null : c.getImovel().getTitulo(), c.getStatus(),
                Fusos.local(c.getUltimaMensagemEm()), mensagemRepository.naoLidas(c.getId(), usuarioId));
    }

    private MensagemResponse resposta(Mensagem m) {
        return new MensagemResponse(m.getId(), m.getConversa().getId(), m.getRemetenteId(),
                m.getConteudo(), Fusos.local(m.getEnviadaEm()), Fusos.local(m.getLidaEm()));
    }
}
