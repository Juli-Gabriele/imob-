package io.github.imob.shared.security;

import io.github.imob.shared.exception.Problemas;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;

/** Respostas 401 e 403 do Spring Security no mesmo formato ProblemDetail da API. */
@Component
@RequiredArgsConstructor
public class RespostasSeguranca {

    private final JsonMapper jsonMapper;

    public AuthenticationEntryPoint naoAutenticado() {
        return (req, resp, ex) -> escrever(resp, Problemas.criar(HttpStatus.UNAUTHORIZED, "NAO_AUTENTICADO",
                "Não autenticado", "Faça login para continuar.", req.getRequestURI()));
    }

    public AccessDeniedHandler acessoNegado() {
        return (req, resp, ex) -> escrever(resp, Problemas.criar(HttpStatus.FORBIDDEN, "ACESSO_NEGADO",
                "Acesso negado", "Seu perfil não tem permissão para esta ação.", req.getRequestURI()));
    }

    private void escrever(HttpServletResponse resp, ProblemDetail pd) throws IOException {
        resp.setStatus(pd.getStatus());
        resp.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        resp.setCharacterEncoding("UTF-8");
        jsonMapper.writeValue(resp.getOutputStream(), pd);
    }
}
