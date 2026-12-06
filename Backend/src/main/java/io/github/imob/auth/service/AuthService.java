package io.github.imob.auth.service;

import io.github.imob.auth.dto.AuthDtos.AtivarContaRequest;
import io.github.imob.auth.dto.AuthDtos.LoginRequest;
import io.github.imob.auth.dto.AuthDtos.RedefinirSenhaRequest;
import io.github.imob.auth.dto.AuthDtos.RegistroRequest;
import io.github.imob.auth.model.RefreshToken;
import io.github.imob.auth.model.TokenSenha;
import io.github.imob.auth.repository.RefreshTokenRepository;
import io.github.imob.auth.repository.TokenSenhaRepository;
import io.github.imob.cliente.service.ClienteService;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.NaoAutenticadoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.mail.EmailService;
import io.github.imob.shared.security.JwtService;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import io.github.imob.usuario.service.ContaService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int MAX_TENTATIVAS = 5;
    private static final Duration BLOQUEIO = Duration.ofMinutes(15);
    private static final Duration VALIDADE_RECUPERACAO = Duration.ofMinutes(30);
    private static final Duration VALIDADE_CONVITE = Duration.ofHours(72);

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final TokenSenhaRepository tokenSenhaRepository;
    private final ContaService contaService;
    private final ClienteService clienteService;
    private final ProprietarioService proprietarioService;
    private final CorretorService corretorService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final AuditoriaService auditoria;

    @Value("${imob.jwt.refresh-days}")
    private long diasRefresh;

    @Value("${imob.termos.versao}")
    private String versaoTermos;

    /** Resultado de login ou refresh: access token + refresh token em claro (vai só para o cookie). */
    public record Sessao(String accessToken, long expiresIn, String refreshToken, ContaResponse conta) {
    }

    @Transactional
    public ContaResponse registrar(RegistroRequest req) {
        if (req.papel() == Papel.ADMIN) {
            throw new RegraNegocioException("PAPEIS_INVALIDOS", "O auto-cadastro é só para cliente, proprietário ou corretor.");
        }
        Usuario u = contaService.criarUsuario(req.email(), passwordEncoder.encode(req.senha()), StatusConta.ATIVA, null);
        u.setTermosVersao(versaoTermos);
        u.setTermosAceitosEm(Instant.now());
        if (req.papel() == Papel.CLIENTE) {
            if (req.cliente() == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe os dados do perfil de cliente.");
            }
            clienteService.criar(u, req.cliente());
        } else if (req.papel() == Papel.CORRETOR) {
            if (req.corretor() == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe os dados do perfil de corretor.");
            }
            corretorService.criar(u, req.corretor());
        } else {
            if (req.proprietario() == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe os dados do perfil de proprietário.");
            }
            proprietarioService.criar(u, req.proprietario());
        }
        emailService.boasVindas(u.getEmail(), u.getNome());
        return contaService.conta(u);
    }

    /** As falhas de senha precisam ser gravadas mesmo quando o login é recusado. */
    @Transactional(noRollbackFor = NaoAutenticadoException.class)
    public Sessao login(LoginRequest req) {
        Instant agora = Instant.now();
        Usuario u = usuarioRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new NaoAutenticadoException("E-mail ou senha inválidos."));
        if (u.loginBloqueado(agora)) {
            throw new NaoAutenticadoException("Login bloqueado temporariamente por tentativas inválidas. Tente mais tarde.");
        }
        if (u.getSenhaHash() == null || !passwordEncoder.matches(req.senha(), u.getSenhaHash())) {
            registrarFalha(u, agora);
            throw new NaoAutenticadoException("E-mail ou senha inválidos.");
        }
        if (u.getStatus() != StatusConta.ATIVA) {
            throw new NaoAutenticadoException("Conta " + u.getStatus().name().toLowerCase().replace('_', ' ') + ".");
        }
        u.setTentativasFalhas(0);
        u.setBloqueadoAte(null);
        return abrirSessao(u, UUID.randomUUID().toString());
    }

    private void registrarFalha(Usuario u, Instant agora) {
        u.setTentativasFalhas(u.getTentativasFalhas() + 1);
        auditoria.registrar(u.getId(), "LOGIN_FALHA", "usuario", u.getId(), Map.of("tentativas", u.getTentativasFalhas()));
        if (u.getTentativasFalhas() >= MAX_TENTATIVAS) {
            u.setBloqueadoAte(agora.plus(BLOQUEIO));
            u.setTentativasFalhas(0);
            auditoria.registrar(u.getId(), "LOGIN_BLOQUEADO", "usuario", u.getId(),
                    Map.of("ate", u.getBloqueadoAte().toString()));
        }
    }

    /**
     * Rotação: cada refresh gera um novo token e revoga o anterior. Reuso de um token
     * já rotacionado revoga toda a família daquele login.
     */
    @Transactional(noRollbackFor = NaoAutenticadoException.class)
    public Sessao refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new NaoAutenticadoException("Sessão expirada. Faça login novamente.");
        }
        Instant agora = Instant.now();
        RefreshToken atual = refreshTokenRepository.findByTokenHash(Tokens.hash(refreshToken))
                .orElseThrow(() -> new NaoAutenticadoException("Sessão inválida. Faça login novamente."));
        if (atual.revogado()) {
            if (atual.getSubstituidoPor() != null) {
                refreshTokenRepository.revogarFamilia(atual.getFamilia(), agora);
                auditoria.registrar(atual.getUsuarioId(), "REFRESH_REUSO", "usuario", atual.getUsuarioId(), null);
            }
            throw new NaoAutenticadoException("Sessão inválida. Faça login novamente.");
        }
        if (!atual.getExpiraEm().isAfter(agora)) {
            throw new NaoAutenticadoException("Sessão expirada. Faça login novamente.");
        }
        Usuario u = usuarioRepository.findComPapeisById(atual.getUsuarioId())
                .filter(x -> x.getStatus() == StatusConta.ATIVA)
                .orElseThrow(() -> new NaoAutenticadoException("Conta não está ativa."));
        Sessao sessao = abrirSessao(u, atual.getFamilia());
        RefreshToken novo = refreshTokenRepository.findByTokenHash(Tokens.hash(sessao.refreshToken())).orElseThrow();
        atual.setRevogadoEm(agora);
        atual.setSubstituidoPor(novo.getId());
        return sessao;
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(Tokens.hash(refreshToken))
                .filter(t -> !t.revogado())
                .ifPresent(t -> t.setRevogadoEm(Instant.now()));
    }

    /** Sempre termina sem erro, para não revelar se o e-mail existe. */
    @Transactional
    public void esqueciSenha(String email) {
        usuarioRepository.findByEmailIgnoreCase(email.trim())
                .filter(u -> u.getStatus() == StatusConta.ATIVA)
                .ifPresent(u -> {
                    String token = gerarTokenSenha(u.getId(), TokenSenha.Tipo.RECUPERACAO, VALIDADE_RECUPERACAO);
                    emailService.recuperacaoSenha(u.getEmail(), token);
                });
    }

    @Transactional
    public void redefinirSenha(RedefinirSenhaRequest req) {
        TokenSenha t = consumirToken(req.token(), TokenSenha.Tipo.RECUPERACAO);
        Usuario u = usuarioRepository.findById(t.getUsuarioId())
                .filter(x -> x.getStatus() == StatusConta.ATIVA)
                .orElseThrow(() -> new RegraNegocioException("TOKEN_INVALIDO", "Link inválido ou expirado."));
        u.setSenhaHash(passwordEncoder.encode(req.novaSenha()));
        u.setTentativasFalhas(0);
        u.setBloqueadoAte(null);
        refreshTokenRepository.revogarDoUsuario(u.getId(), Instant.now());
        auditoria.registrar(u.getId(), "SENHA_REDEFINIDA", "usuario", u.getId(), null);
    }

    /** O lead define a senha com o token do convite e a conta passa a ATIVA (seção 2.2). */
    @Transactional
    public ContaResponse ativar(AtivarContaRequest req) {
        TokenSenha t = consumirToken(req.token(), TokenSenha.Tipo.ATIVACAO);
        Usuario u = usuarioRepository.findComPapeisById(t.getUsuarioId())
                .filter(x -> x.getStatus() == StatusConta.PENDENTE_ATIVACAO)
                .orElseThrow(() -> new RegraNegocioException("TOKEN_INVALIDO", "Link inválido ou expirado."));
        u.setSenhaHash(passwordEncoder.encode(req.senha()));
        u.setStatus(StatusConta.ATIVA);
        u.setTermosVersao(versaoTermos);
        u.setTermosAceitosEm(Instant.now());
        auditoria.registrar(u.getId(), "LEAD_ATIVADO", "usuario", u.getId(), null);
        return contaService.conta(u);
    }

    /** Convite de lead: token de uso único válido por 72 horas, enviado por e-mail. */
    @Transactional
    public void enviarConviteLead(Usuario lead, String nome) {
        String token = gerarTokenSenha(lead.getId(), TokenSenha.Tipo.ATIVACAO, VALIDADE_CONVITE);
        emailService.conviteLead(lead.getEmail(), nome, token);
    }

    @EventListener
    @Transactional
    public void aoRevogarSessoes(ContaEventos.SessoesRevogadas evento) {
        refreshTokenRepository.revogarDoUsuario(evento.usuarioId(), Instant.now());
    }

    public long diasRefresh() {
        return diasRefresh;
    }

    private Sessao abrirSessao(Usuario u, String familia) {
        String refresh = Tokens.novo();
        refreshTokenRepository.save(new RefreshToken(u.getId(), Tokens.hash(refresh), familia,
                Instant.now().plus(Duration.ofDays(diasRefresh))));
        String access = jwtService.gerar(u.getId(), u.getPapeis());
        return new Sessao(access, jwtService.validadeEmSegundos(), refresh, contaService.conta(u));
    }

    private String gerarTokenSenha(Long usuarioId, TokenSenha.Tipo tipo, Duration validade) {
        Instant agora = Instant.now();
        tokenSenhaRepository.invalidarAnteriores(usuarioId, tipo, agora);
        String token = Tokens.novo();
        tokenSenhaRepository.save(new TokenSenha(usuarioId, Tokens.hash(token), tipo, agora.plus(validade)));
        return token;
    }

    private TokenSenha consumirToken(String token, TokenSenha.Tipo tipo) {
        Instant agora = Instant.now();
        TokenSenha t = tokenSenhaRepository.findByTokenHashAndTipo(Tokens.hash(token), tipo)
                .filter(x -> x.valido(agora))
                .orElseThrow(() -> new RegraNegocioException("TOKEN_INVALIDO", "Link inválido ou expirado."));
        t.setUsadoEm(agora);
        return t;
    }
}
