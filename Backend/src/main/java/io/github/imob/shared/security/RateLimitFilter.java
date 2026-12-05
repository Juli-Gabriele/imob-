package io.github.imob.shared.security;

import io.github.imob.shared.exception.Problemas;
import io.github.imob.shared.web.Requisicoes;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Limite de requisições por janela de 1 minuto (RNF16): login e recuperação de senha
 * (10 por IP), mensagens (30 por usuário) e propostas (10 por usuário).
 * Implementação em memória, suficiente para uma instância.
 */
@Component
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long JANELA_MS = 60_000;
    private static final Pattern MENSAGENS = Pattern.compile("^/api/v1/conversations/\\d+/messages$");

    private final JsonMapper jsonMapper;
    private final Map<String, Deque<Long>> acessos = new ConcurrentHashMap<>();

    @Value("${imob.rate-limit.enabled:true}")
    private boolean ativo;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Regra regra = ativo ? regra(request) : null;
        if (regra != null && !permitir(regra.chave(), regra.limite())) {
            responder429(request, response);
            return;
        }
        chain.doFilter(request, response);
    }

    private Regra regra(HttpServletRequest req) {
        if (!"POST".equals(req.getMethod())) {
            return null;
        }
        String uri = req.getRequestURI();
        String ip = Requisicoes.ip(req);
        if (uri.equals("/api/v1/auth/login") || uri.equals("/api/v1/auth/forgot-password")) {
            return new Regra(uri + "|" + ip, 10);
        }
        // Roda depois do filtro JWT: com usuário autenticado, o limite é por conta; sem, por IP.
        Object usuarioId = req.getAttribute(JwtAuthenticationFilter.ATRIBUTO_USUARIO);
        String quem = usuarioId != null ? "u" + usuarioId : ip;
        if (MENSAGENS.matcher(uri).matches()) {
            return new Regra("msg|" + quem, 30);
        }
        if (uri.equals("/api/v1/proposals") || uri.matches("^/api/v1/proposals/\\d+/counter$")) {
            return new Regra("prop|" + quem, 10);
        }
        return null;
    }

    private boolean permitir(String chave, int limite) {
        long agora = System.currentTimeMillis();
        Deque<Long> fila = acessos.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (fila) {
            while (!fila.isEmpty() && agora - fila.peekFirst() > JANELA_MS) {
                fila.pollFirst();
            }
            if (fila.size() >= limite) {
                return false;
            }
            fila.addLast(agora);
            return true;
        }
    }

    /** Descarta as janelas vencidas para o mapa não crescer sem limite. */
    @Scheduled(fixedDelay = JANELA_MS * 5)
    public void limparJanelasVencidas() {
        long limite = System.currentTimeMillis() - JANELA_MS;
        acessos.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                Long ultimo = e.getValue().peekLast();
                return ultimo == null || ultimo < limite;
            }
        });
    }

    private void responder429(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        ProblemDetail pd = Problemas.criar(HttpStatus.TOO_MANY_REQUESTS, "LIMITE_REQUISICOES", "Muitas requisições",
                "Limite de requisições atingido. Tente novamente em instantes.", req.getRequestURI());
        resp.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        resp.setHeader("Retry-After", "60");
        resp.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        resp.setCharacterEncoding("UTF-8");
        jsonMapper.writeValue(resp.getOutputStream(), pd);
    }

    private record Regra(String chave, int limite) {
    }
}
