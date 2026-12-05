package io.github.imob.usuario.config;

import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import io.github.imob.usuario.service.ContaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cria o admin inicial na primeira inicialização, só se não existir admin (seção 9.3).
 * A senha vem de variável de ambiente, nunca do SQL.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminInicialRunner implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;
    private final ContaService contaService;
    private final PasswordEncoder passwordEncoder;

    @Value("${imob.admin.email:}")
    private String email;

    @Value("${imob.admin.initial-password:}")
    private String senha;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (usuarioRepository.contarPorPapelEStatus(Papel.ADMIN, StatusConta.ATIVA) > 0) {
            return;
        }
        if (email.isBlank() || senha.isBlank()) {
            log.warn("Nenhum admin ativo e ADMIN_EMAIL/ADMIN_INITIAL_PASSWORD não definidos: admin inicial não criado.");
            return;
        }
        Usuario admin = contaService.criarUsuario(email, passwordEncoder.encode(senha), StatusConta.ATIVA,
                "Administrador");
        admin.getPapeis().add(Papel.ADMIN);
        log.info("Admin inicial criado: {}", admin.getEmail());
    }
}
