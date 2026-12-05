package io.github.imob.shared.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Exceção base das regras de negócio. Carrega o status HTTP e o código estável
 * que o Angular usa para escolher a mensagem (seção 12.2).
 */
@Getter
public class NegocioException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public NegocioException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}
