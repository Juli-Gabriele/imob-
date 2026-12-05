package io.github.imob.usuario.service;

import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

/**
 * Conta de login (seção 2): criação com e-mail único (RN03) e a visão da conta com os
 * perfis de cada papel, que vêm dos módulos cliente, proprietario e corretor.
 */
@Service
@RequiredArgsConstructor
public class ContaService {

    private final UsuarioRepository usuarioRepository;
    private final ClienteService clienteService;
    private final ProprietarioService proprietarioService;
    private final CorretorService corretorService;

    @Transactional
    public Usuario criarUsuario(String email, String senhaHash, StatusConta status, String nome) {
        String normalizado = email.trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(normalizado)) {
            throw new ConflitoException("EMAIL_JA_CADASTRADO", "Já existe uma conta com este e-mail.");
        }
        Usuario usuario = new Usuario();
        usuario.setEmail(normalizado);
        usuario.setSenhaHash(senhaHash);
        usuario.setStatus(status);
        usuario.setNome(nome);
        return usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public boolean existeEmail(String email) {
        return usuarioRepository.existsByEmailIgnoreCase(email.trim());
    }

    @Transactional(readOnly = true)
    public ContaResponse conta(Long usuarioId) {
        return conta(usuarioRepository.findComPapeisById(usuarioId).orElseThrow(NaoEncontradoException::new));
    }

    public ContaResponse conta(Usuario u) {
        return new ContaResponse(u.getId(), u.getEmail(), u.getNome(), u.getStatus(), Set.copyOf(u.getPapeis()),
                u.tem(Papel.CLIENTE) ? clienteService.perfil(u.getId()).orElse(null) : null,
                u.tem(Papel.PROPRIETARIO) ? proprietarioService.perfil(u.getId()).orElse(null) : null,
                u.tem(Papel.CORRETOR) ? corretorService.perfil(u.getId()).orElse(null) : null,
                Fusos.local(u.getCriadoEm()));
    }
}
