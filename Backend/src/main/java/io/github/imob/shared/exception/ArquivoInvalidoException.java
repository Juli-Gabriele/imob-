package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Arquivo de tipo não aceito (415) ou acima do limite (413). */
public class ArquivoInvalidoException extends NegocioException {

    public ArquivoInvalidoException(HttpStatus status, String message) {
        super(status, "ARQUIVO_INVALIDO", message);
    }
}
