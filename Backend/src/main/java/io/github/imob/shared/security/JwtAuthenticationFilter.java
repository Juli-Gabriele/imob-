package io.github.imob.shared.security;

import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import io.github.imob.usuario.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.EnumSet;
import java.util.Optional;
import java.util.Set;

/**
 * Lê o Bearer token, valida e confere a cada requisição se a conta está ATIVA
 * (seção 4.1). Conta bloqueada ou inativa fica sem autenticação e recebe 401.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    /** Atributo da requisição com o id do usuário autenticado (usado pelo limite de requisições). */
    public static final String ATRIBUTO_USUARIO = "usuarioId";

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            jwtService.validar(header.substring(7))
                    .flatMap(this::usuarioAtivo)
                    .ifPresent(u -> autenticar(u, request));
        }
        chain.doFilter(request, response);
    }

    private Optional<Usuario> usuarioAtivo(Long id) {
        return usuarioRepository.findComPapeisById(id).filter(u -> u.getStatus() == StatusConta.ATIVA);
    }

    private void autenticar(Usuario usuario, HttpServletRequest request) {
        UsuarioLogado principal = new UsuarioLogado(usuario.getId(),
                usuario.getPapeis().isEmpty() ? Set.of() : EnumSet.copyOf(usuario.getPapeis()));
        var authorities = usuario.getPapeis().stream().map(p -> new SimpleGrantedAuthority(p.authority())).toList();
        var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
        SecurityContextHolder.getContext().setAuthentication(auth);
        request.setAttribute(ATRIBUTO_USUARIO, usuario.getId());
    }
}
