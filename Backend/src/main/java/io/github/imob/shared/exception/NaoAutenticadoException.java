package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Credenciais ou token inválidos, ou conta não ativa: 401. */
public class NaoAutenticadoException extends NegocioException {

    public NaoAutenticadoException(String message) {
        super(HttpStatus.UNAUTHORIZED, "NAO_AUTENTICADO", message);
    }
}
