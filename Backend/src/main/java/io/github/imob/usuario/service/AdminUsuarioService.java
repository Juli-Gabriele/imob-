package io.github.imob.usuario.service;

import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.dto.UsuarioDtos.CriarUsuarioAdminRequest;
import io.github.imob.usuario.dto.UsuarioDtos.DefinirPapeisRequest;
import io.github.imob.usuario.dto.UsuarioDtos.EditarUsuarioAdminRequest;
import io.github.imob.usuario.dto.UsuarioDtos.MudarStatusRequest;
import io.github.imob.usuario.dto.UsuarioDtos.UsuarioResumoResponse;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AdminUsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final ContaService contaService;
    private final ClienteService clienteService;
    private final ProprietarioService proprietarioService;
    private final CorretorService corretorService;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;

    @Transactional(readOnly = true)
    public PageResponse<UsuarioResumoResponse> listar(Papel papel, StatusConta status, String email, Pageable pageable) {
        return PageResponse.of(usuarioRepository.buscar(papel, status, email, pageable), this::resumo);
    }

    @Transactional(readOnly = true)
    public ContaResponse detalhe(Long id) {
        return contaService.conta(id);
    }

    @Transactional
    public ContaResponse criar(Long adminId, CriarUsuarioAdminRequest req) {
        if (req.papel() != Papel.CORRETOR && req.papel() != Papel.ADMIN) {
            throw new RegraNegocioException("PAPEIS_INVALIDOS", "O admin cria apenas corretores e admins.");
        }
        if (req.papel() == Papel.CORRETOR && req.corretor() == null) {
            throw new RegraNegocioException("VALIDACAO", "Informe os dados do corretor (CPF e CRECI).");
        }
        if (req.papel() == Papel.ADMIN && (req.nome() == null || req.nome().isBlank())) {
            throw new RegraNegocioException("VALIDACAO", "Informe o nome do admin.");
        }
        Usuario u = contaService.criarUsuario(req.email(), passwordEncoder.encode(req.senha()), StatusConta.ATIVA,
                req.nome());
        if (req.papel() == Papel.CORRETOR) {
            corretorService.criar(u, req.corretor());
        } else {
            u.getPapeis().add(Papel.ADMIN);
        }
        auditoria.registrar(adminId, "USUARIO_CRIADO", "usuario", u.getId(), Map.of("papel", req.papel()));
        return contaService.conta(u);
    }

    @Transactional
    public ContaResponse editar(Long adminId, Long id, EditarUsuarioAdminRequest req) {
        Usuario u = buscar(id);
        if (req.nome() != null && !req.nome().isBlank()) {
            u.setNome(req.nome().trim());
        }
        if (req.corretor() != null && u.tem(Papel.CORRETOR)) {
            corretorService.editarPeloAdmin(id, req.corretor());
        }
        auditoria.registrar(adminId, "USUARIO_EDITADO", "usuario", id, null);
        return contaService.conta(u);
    }

    /** Ativa, desativa, bloqueia e desbloqueia. Nunca remove o último admin ativo (RN27). */
    @Transactional
    public ContaResponse mudarStatus(Long adminId, Long id, MudarStatusRequest req) {
        Usuario u = buscar(id);
        if (req.status() == StatusConta.ANONIMIZADA || req.status() == StatusConta.PENDENTE_ATIVACAO) {
            throw new RegraNegocioException("STATUS_INVALIDO", "Status não pode ser definido pelo admin.");
        }
        if (u.getStatus() == StatusConta.ANONIMIZADA) {
            throw new RegraNegocioException("STATUS_INVALIDO", "Conta anonimizada não pode ser reativada.");
        }
        StatusConta anterior = u.getStatus();
        if (u.tem(Papel.ADMIN) && anterior == StatusConta.ATIVA && req.status() != StatusConta.ATIVA) {
            garantirOutroAdminAtivo();
        }
        u.setStatus(req.status());
        if (req.status() == StatusConta.ATIVA) {
            u.setTentativasFalhas(0);
            u.setBloqueadoAte(null);
        } else {
            eventos.publishEvent(new ContaEventos.SessoesRevogadas(id));
        }
        Map<String, Object> dados = new HashMap<>();
        dados.put("de", anterior);
        dados.put("para", req.status());
        if (req.motivo() != null) {
            dados.put("motivo", req.motivo());
        }
        auditoria.registrar(adminId, "STATUS_CONTA_ALTERADO", "usuario", id, dados);
        return contaService.conta(u);
    }

    /** Define papéis respeitando RN01. Só remove papéis; criar perfil novo exige os dados (fluxos próprios). */
    @Transactional
    public ContaResponse definirPapeis(Long adminId, Long id, DefinirPapeisRequest req) {
        Usuario u = buscar(id);
        Set<Papel> novos = EnumSet.copyOf(req.papeis());
        PapelRegras.validarCombinacao(novos);
        for (Papel p : novos) {
            if (!u.tem(p) && p != Papel.ADMIN) {
                throw new RegraNegocioException("PERFIL_INEXISTENTE",
                        "O papel " + p + " exige um perfil cadastrado; use o fluxo de cadastro do papel.");
            }
        }
        if (u.tem(Papel.ADMIN) && !novos.contains(Papel.ADMIN) && u.getStatus() == StatusConta.ATIVA) {
            garantirOutroAdminAtivo();
        }
        Set<Papel> anteriores = u.getPapeis().isEmpty() ? EnumSet.noneOf(Papel.class) : EnumSet.copyOf(u.getPapeis());
        u.getPapeis().clear();
        u.getPapeis().addAll(novos);
        eventos.publishEvent(new ContaEventos.SessoesRevogadas(id));
        auditoria.registrar(adminId, "PAPEIS_ALTERADOS", "usuario", id, Map.of("de", anteriores, "para", novos));
        return contaService.conta(u);
    }

    private void garantirOutroAdminAtivo() {
        if (usuarioRepository.contarPorPapelEStatus(Papel.ADMIN, StatusConta.ATIVA) <= 1) {
            throw new RegraNegocioException("ULTIMO_ADMIN", "Sempre deve existir pelo menos um admin ativo.");
        }
    }

    private UsuarioResumoResponse resumo(Usuario u) {
        String cpf = null;
        if (u.tem(Papel.CLIENTE)) {
            cpf = clienteService.cpf(u.getId()).orElse(null);
        } else if (u.tem(Papel.CORRETOR)) {
            cpf = corretorService.cpf(u.getId()).orElse(null);
        } else if (u.tem(Papel.PROPRIETARIO)) {
            cpf = proprietarioService.cpf(u.getId()).orElse(null);
        }
        return new UsuarioResumoResponse(u.getId(), u.getEmail(), u.getNome(), u.getStatus(), Set.copyOf(u.getPapeis()),
                Textos.mascararCpf(cpf), Fusos.local(u.getCriadoEm()));
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findComPapeisById(id).orElseThrow(NaoEncontradoException::new);
    }
}
