package io.github.imob.usuario.service;

import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoAutenticadoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.usuario.dto.UsuarioDtos.AtivarPapelRequest;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.dto.UsuarioDtos.EditarContaRequest;
import io.github.imob.usuario.dto.UsuarioDtos.TrocarEmailRequest;
import io.github.imob.usuario.dto.UsuarioDtos.TrocarSenhaRequest;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final ContaService contaService;
    private final ClienteService clienteService;
    private final ProprietarioService proprietarioService;
    private final CorretorService corretorService;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;
    private final List<DadosPessoaisExportador> exportadores;

    @Transactional(readOnly = true)
    public ContaResponse me(Long usuarioId) {
        return contaService.conta(usuarioId);
    }

    /** Cada bloco do pedido é tratado pelo módulo do perfil correspondente. */
    @Transactional
    public ContaResponse editar(Long usuarioId, EditarContaRequest req) {
        Usuario u = buscar(usuarioId);
        if (req.nome() != null && !req.nome().isBlank()) {
            u.setNome(req.nome().trim());
        }
        if (req.cliente() != null && u.tem(Papel.CLIENTE)) {
            clienteService.editar(usuarioId, req.cliente());
        }
        if (req.proprietario() != null && u.tem(Papel.PROPRIETARIO)) {
            proprietarioService.editar(usuarioId, req.proprietario());
        }
        if (req.corretor() != null && u.tem(Papel.CORRETOR)) {
            corretorService.editarProprio(usuarioId, req.corretor());
        }
        return contaService.conta(u);
    }

    /** O e-mail é o login: exige a senha atual para uma sessão roubada não tomar a conta. */
    @Transactional
    public ContaResponse trocarEmail(Long usuarioId, TrocarEmailRequest req) {
        Usuario u = buscar(usuarioId);
        conferirSenha(u, req.senhaAtual());
        String novo = req.novoEmail().trim().toLowerCase();
        if (!novo.equals(u.getEmail())) {
            if (contaService.existeEmail(novo)) {
                throw new ConflitoException("EMAIL_JA_CADASTRADO", "Já existe uma conta com este e-mail.");
            }
            u.setEmail(novo);
            auditoria.registrar(usuarioId, "EMAIL_ALTERADO", "usuario", usuarioId, null);
        }
        return contaService.conta(u);
    }

    @Transactional
    public void trocarSenha(Long usuarioId, TrocarSenhaRequest req) {
        Usuario u = buscar(usuarioId);
        conferirSenha(u, req.senhaAtual());
        u.setSenhaHash(passwordEncoder.encode(req.novaSenha()));
        auditoria.registrar(usuarioId, "SENHA_ALTERADA", "usuario", usuarioId, null);
    }

    /** O usuário logado ativa o papel cliente ou proprietário na própria conta (seção 2.1). */
    @Transactional
    public ContaResponse ativarPapel(Long usuarioId, AtivarPapelRequest req) {
        Usuario u = buscar(usuarioId);
        switch (req.papel()) {
            case CLIENTE -> {
                if (req.cliente() == null) {
                    throw new RegraNegocioException("VALIDACAO", "Informe os dados do perfil de cliente.");
                }
                clienteService.criar(u, req.cliente());
            }
            case PROPRIETARIO -> {
                if (req.proprietario() == null) {
                    throw new RegraNegocioException("VALIDACAO", "Informe os dados do perfil de proprietário.");
                }
                proprietarioService.criar(u, req.proprietario());
            }
            default -> throw new RegraNegocioException("PAPEIS_INVALIDOS",
                    "Só é possível ativar os papéis CLIENTE ou PROPRIETARIO.");
        }
        auditoria.registrar(usuarioId, "PAPEL_ATIVADO", "usuario", usuarioId, Map.of("papel", req.papel()));
        return contaService.conta(u);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportar(Long usuarioId) {
        Map<String, Object> dados = new LinkedHashMap<>();
        dados.put("conta", contaService.conta(usuarioId));
        for (DadosPessoaisExportador exportador : exportadores) {
            dados.put(exportador.secao(), exportador.exportar(usuarioId));
        }
        auditoria.registrar(usuarioId, "DADOS_EXPORTADOS", "usuario", usuarioId, null);
        return dados;
    }

    /**
     * Exclusão LGPD: anonimiza nome, CPF, e-mail, telefone e foto; apaga favoritos e
     * preferências; mantém propostas, visitas e negociações (seção 4.11, RN28).
     */
    @Transactional
    public void anonimizar(Long usuarioId) {
        Usuario u = buscar(usuarioId);
        eventos.publishEvent(new ContaEventos.AnonimizacaoSolicitada(usuarioId));
        u.setEmail("anonimizado-" + usuarioId + "@anonimo.invalid");
        u.setNome("Usuário anonimizado");
        u.setSenhaHash(null);
        u.setStatus(StatusConta.ANONIMIZADA);
        clienteService.anonimizar(usuarioId);
        proprietarioService.anonimizar(usuarioId);
        eventos.publishEvent(new ContaEventos.ContaAnonimizada(usuarioId));
        eventos.publishEvent(new ContaEventos.SessoesRevogadas(usuarioId));
        auditoria.registrar(usuarioId, "CONTA_ANONIMIZADA", "usuario", usuarioId,
                Map.of("em", Instant.now().toString()));
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findComPapeisById(id).orElseThrow(NaoEncontradoException::new);
    }

    private void conferirSenha(Usuario u, String senhaAtual) {
        if (u.getSenhaHash() == null || !passwordEncoder.matches(senhaAtual, u.getSenhaHash())) {
            throw new NaoAutenticadoException("Senha atual incorreta.");
        }
    }
}
