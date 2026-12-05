package io.github.imob.shared.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.List;
import java.util.Map;

/**
 * Converte toda exceção em ProblemDetail. Stack trace, SQL e detalhes de
 * infraestrutura nunca saem na resposta (seção 12).
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(NegocioException.class)
    public ProblemDetail negocio(NegocioException ex, HttpServletRequest req) {
        return Problemas.criar(ex.getStatus(), ex.getCode(), titulo(ex.getStatus()), ex.getMessage(), req.getRequestURI());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validacao(MethodArgumentNotValidException ex, HttpServletRequest req) {
        List<Map<String, String>> erros = ex.getBindingResult().getFieldErrors().stream()
                .map(GlobalExceptionHandler::erro)
                .toList();
        List<Map<String, String>> globais = ex.getBindingResult().getGlobalErrors().stream()
                .map(e -> Map.of("field", e.getObjectName(), "message", String.valueOf(e.getDefaultMessage())))
                .toList();
        ProblemDetail pd = Problemas.criar(HttpStatus.BAD_REQUEST, "VALIDACAO", "Dados inválidos",
                "Um ou mais campos estão inválidos.", req.getRequestURI());
        return Problemas.comErros(pd, concat(erros, globais));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ProblemDetail violacao(ConstraintViolationException ex, HttpServletRequest req) {
        List<Map<String, String>> erros = ex.getConstraintViolations().stream()
                .map(v -> Map.of("field", v.getPropertyPath().toString(), "message", v.getMessage()))
                .toList();
        ProblemDetail pd = Problemas.criar(HttpStatus.BAD_REQUEST, "VALIDACAO", "Dados inválidos",
                "Um ou mais campos estão inválidos.", req.getRequestURI());
        return Problemas.comErros(pd, erros);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    public ProblemDetail malformado(Exception ex, HttpServletRequest req) {
        log.debug("Requisição malformada em {}: {}", req.getRequestURI(), ex.getMessage());
        return Problemas.criar(HttpStatus.BAD_REQUEST, "VALIDACAO", "Dados inválidos",
                "Requisição malformada ou parâmetro inválido.", req.getRequestURI());
    }

    @ExceptionHandler({AccessDeniedException.class, AuthorizationDeniedException.class})
    public ProblemDetail acessoNegado(Exception ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.FORBIDDEN, "ACESSO_NEGADO", "Acesso negado",
                "Seu perfil não tem permissão para esta ação.", req.getRequestURI());
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ProblemDetail versao(ObjectOptimisticLockingFailureException ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.CONFLICT, "CONFLITO_VERSAO", "Conflito de versão",
                "O registro foi alterado por outra operação. Recarregue e tente de novo.", req.getRequestURI());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail integridade(DataIntegrityViolationException ex, HttpServletRequest req) {
        log.warn("Violação de integridade: {}", ex.getMostSpecificCause().getMessage());
        return Problemas.criar(HttpStatus.CONFLICT, "DUPLICIDADE", "Conflito",
                "A operação viola uma restrição de unicidade ou de integridade.", req.getRequestURI());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ProblemDetail tamanho(MaxUploadSizeExceededException ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.PAYLOAD_TOO_LARGE, "ARQUIVO_INVALIDO", "Arquivo muito grande",
                "O arquivo passa do limite de 5 MB.", req.getRequestURI());
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ProblemDetail midia(HttpMediaTypeNotSupportedException ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "VALIDACAO", "Tipo de conteúdo não aceito",
                ex.getMessage(), req.getRequestURI());
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ProblemDetail metodo(HttpRequestMethodNotSupportedException ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.METHOD_NOT_ALLOWED, "METODO_NAO_PERMITIDO", "Método não permitido",
                ex.getMessage(), req.getRequestURI());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ProblemDetail semRecurso(NoResourceFoundException ex, HttpServletRequest req) {
        return Problemas.criar(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Não encontrado",
                "Recurso não encontrado.", req.getRequestURI());
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail inesperado(Exception ex, HttpServletRequest req) {
        log.error("Erro inesperado em {} {}", req.getMethod(), req.getRequestURI(), ex);
        return Problemas.criar(HttpStatus.INTERNAL_SERVER_ERROR, "ERRO_INTERNO", "Erro interno",
                "Ocorreu um erro inesperado. Informe o traceId ao suporte.", req.getRequestURI());
    }

    private static Map<String, String> erro(FieldError e) {
        return Map.of("field", e.getField(), "message", String.valueOf(e.getDefaultMessage()));
    }

    private static List<Map<String, String>> concat(List<Map<String, String>> a, List<Map<String, String>> b) {
        return java.util.stream.Stream.concat(a.stream(), b.stream()).toList();
    }

    private static String titulo(HttpStatus status) {
        return switch (status) {
            case NOT_FOUND -> "Não encontrado";
            case CONFLICT -> "Conflito";
            case UNAUTHORIZED -> "Não autenticado";
            case FORBIDDEN -> "Acesso negado";
            case UNPROCESSABLE_CONTENT -> "Regra de negócio violada";
            case TOO_MANY_REQUESTS -> "Muitas requisições";
            case PAYLOAD_TOO_LARGE, UNSUPPORTED_MEDIA_TYPE -> "Arquivo inválido";
            default -> "Dados inválidos";
        };
    }
}
