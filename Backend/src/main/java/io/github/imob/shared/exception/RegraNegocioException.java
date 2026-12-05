package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Regra de negócio violada com dados válidos: 422. */
public class RegraNegocioException extends NegocioException {

    public RegraNegocioException(String code, String message) {
        super(HttpStatus.UNPROCESSABLE_CONTENT, code, message);
    }
}
