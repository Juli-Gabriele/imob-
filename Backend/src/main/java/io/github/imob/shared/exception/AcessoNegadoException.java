package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Papel sem permissão para a ação: 403. */
public class AcessoNegadoException extends NegocioException {

    public AcessoNegadoException(String message) {
        super(HttpStatus.FORBIDDEN, "ACESSO_NEGADO", message);
    }
}
