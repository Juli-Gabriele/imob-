package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Duplicidade, horário ocupado ou estado incompatível: 409. */
public class ConflitoException extends NegocioException {

    public ConflitoException(String code, String message) {
        super(HttpStatus.CONFLICT, code, message);
    }
}
