package io.github.imob.atendimento.service;

import io.github.imob.atendimento.dto.AtendimentoDtos.AtendimentoResponse;
import io.github.imob.atendimento.dto.AtendimentoDtos.AtualizarAtendimentoRequest;
import io.github.imob.atendimento.dto.AtendimentoDtos.ClienteAtendidoRequest;
import io.github.imob.atendimento.dto.AtendimentoDtos.ClienteAtendidoResponse;
import io.github.imob.atendimento.dto.AtendimentoDtos.LeadRequest;
import io.github.imob.atendimento.event.AtendimentoEventos;
import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.repository.AtendimentoRepository;
import io.github.imob.auth.service.AuthService;
import io.github.imob.cliente.dto.ClienteDtos.PerfilClienteRequest;
import io.github.imob.cliente.model.Cliente;
import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.service.ContaService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AtendimentoService {

    private final AtendimentoRepository repository;
    private final ContaService contaService;
    private final ClienteService clienteService;
    private final CorretorService corretorService;
    private final AuthService authService;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;

    /**
     * Regras de atribuição: a interação do cliente com um imóvel abre (ou reaproveita) um
     * atendimento com o corretor responsável do imóvel; sem corretor, vai para a fila do admin.
     */
    @Transactional
    public Atendimento garantir(Long clienteId, Long corretorId, Atendimento.Origem origem) {
        var existente = corretorId == null
                ? repository.findFirstByCorretorIsNullAndClienteIdAndStatus(clienteId, Atendimento.Status.ATIVO)
                : repository.findFirstByCorretorIdAndClienteIdAndStatus(corretorId, clienteId, Atendimento.Status.ATIVO);
        return existente.orElseGet(() -> {
            Atendimento a = novo(clienteId, corretorId, origem);
            if (corretorId != null) {
                eventos.publishEvent(new NotificacaoEvento(corretorId, "NOVO_ATENDIMENTO", "Novo atendimento",
                        "Um cliente iniciou contato com você.", "atendimento", a.getId()));
            }
            return a;
        });
    }

    public boolean vinculado(Long corretorId, Long clienteId) {
        return repository.existsByCorretorIdAndClienteIdAndStatus(corretorId, clienteId, Atendimento.Status.ATIVO);
    }

    /** RN23: o corretor só acessa clientes com atendimento ativo com ele. */
    public void exigirVinculo(Long corretorId, Long clienteId) {
        if (!vinculado(corretorId, clienteId)) {
            throw new NaoEncontradoException("Cliente não encontrado.");
        }
    }

    /** Cadastra um lead (conta PENDENTE_ATIVACAO, sem senha) e envia o convite por e-mail. */
    @Transactional
    public ClienteAtendidoResponse cadastrarLead(Long corretorId, LeadRequest req) {
        String cpf = req.cpf() == null || req.cpf().isBlank() ? null : Textos.somenteDigitos(req.cpf());
        if (contaService.existeEmail(req.email())
                || (cpf != null && clienteService.existeCpf(cpf))) {
            throw new ConflitoException("CLIENTE_JA_CADASTRADO",
                    "Já existe um cliente com este e-mail ou CPF. Peça ao cliente para iniciar o contato pela plataforma.");
        }
        Usuario u = contaService.criarUsuario(req.email(), null, StatusConta.PENDENTE_ATIVACAO, req.nome());
        Cliente c = clienteService.criar(u, new PerfilClienteRequest(req.nome(), cpf, req.telefone(),
                req.dataNascimento(), null));
        Atendimento a = novo(c.getId(), corretorId, Atendimento.Origem.CADASTRO_CORRETOR);
        a.setObservacoes(req.observacoes());
        authService.enviarConviteLead(u, req.nome());
        auditoria.registrar(corretorId, "LEAD_CADASTRADO", "cliente", c.getId(), null);
        return cliente(c);
    }

    @Transactional(readOnly = true)
    public PageResponse<ClienteAtendidoResponse> clientesDoCorretor(Long corretorId, Pageable pageable) {
        return PageResponse.of(repository.findByCorretorIdAndStatus(corretorId, Atendimento.Status.ATIVO, pageable),
                a -> cliente(a.getCliente()));
    }

    @Transactional(readOnly = true)
    public ClienteAtendidoResponse clienteAtendido(Long corretorId, Long clienteId) {
        exigirVinculo(corretorId, clienteId);
        return cliente(clienteService.obter(clienteId));
    }

    @Transactional
    public ClienteAtendidoResponse atualizarCliente(Long corretorId, Long clienteId, ClienteAtendidoRequest req) {
        exigirVinculo(corretorId, clienteId);
        return cliente(clienteService.atualizarPeloCorretor(clienteId, req.nome(), req.telefone(), req.dataNascimento()));
    }

    @Transactional(readOnly = true)
    public PageResponse<AtendimentoResponse> listar(UsuarioLogado u, boolean semCorretor, Atendimento.Status status,
                                                    Pageable pageable) {
        Long corretorId = u.admin() ? null : u.id();
        return PageResponse.of(repository.buscar(corretorId, !u.admin() ? false : semCorretor, status, pageable),
                this::resposta);
    }

    @Transactional
    public AtendimentoResponse atualizar(UsuarioLogado u, Long id, AtualizarAtendimentoRequest req) {
        Atendimento a = repository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (!u.admin() && !u.id().equals(a.corretorId())) {
            throw new NaoEncontradoException();
        }
        if (req.observacoes() != null) {
            a.setObservacoes(req.observacoes());
        }
        if (Boolean.TRUE.equals(req.encerrar()) && a.getStatus() == Atendimento.Status.ATIVO) {
            a.setStatus(Atendimento.Status.ENCERRADO);
            a.setFim(Instant.now());
        }
        return resposta(a);
    }

    /** O admin atribui ou transfere o atendimento; a transferência gera auditoria. */
    @Transactional
    public AtendimentoResponse transferir(Long adminId, Long id, Long corretorId) {
        Atendimento a = repository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (a.getStatus() != Atendimento.Status.ATIVO) {
            throw new RegraNegocioException("ATENDIMENTO_ENCERRADO", "Atendimento encerrado não pode ser transferido.");
        }
        Corretor novo = corretorService.obterAtivo(corretorId);
        Long anterior = a.corretorId();
        a.setCorretor(novo);
        Map<String, Object> dados = new HashMap<>();
        dados.put("de", anterior);
        dados.put("para", corretorId);
        auditoria.registrar(adminId, "ATENDIMENTO_TRANSFERIDO", "atendimento", id, dados);
        eventos.publishEvent(new AtendimentoEventos.CorretorAtribuido(id, corretorId));
        eventos.publishEvent(new NotificacaoEvento(corretorId, "ATENDIMENTO_ATRIBUIDO", "Atendimento atribuído a você",
                "Você recebeu um novo atendimento.", "atendimento", id));
        return resposta(a);
    }

    private Atendimento novo(Long clienteId, Long corretorId, Atendimento.Origem origem) {
        Atendimento a = new Atendimento();
        a.setCliente(clienteService.obter(clienteId));
        a.setCorretor(corretorId == null ? null : corretorService.obter(corretorId));
        a.setOrigem(origem);
        a.setInicio(Instant.now());
        return repository.save(a);
    }

    private ClienteAtendidoResponse cliente(Cliente c) {
        return new ClienteAtendidoResponse(c.getId(), c.getNome(), c.getUsuario().getEmail(), c.getCpf(), c.getTelefone(),
                c.getDataNascimento(), c.getUsuario().getStatus() == StatusConta.ATIVA);
    }

    private AtendimentoResponse resposta(Atendimento a) {
        return new AtendimentoResponse(a.getId(), a.corretorId(), a.getCorretor() == null ? null : a.getCorretor().getNome(),
                a.clienteId(), a.getCliente().getNome(), a.getStatus(), a.getOrigem(), Fusos.local(a.getInicio()),
                Fusos.local(a.getFim()), a.getObservacoes());
    }
}
