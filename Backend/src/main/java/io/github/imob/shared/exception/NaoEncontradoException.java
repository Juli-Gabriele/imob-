package io.github.imob.shared.exception;

import org.springframework.http.HttpStatus;

/** Recurso inexistente ou de outro usuário: responde 404 para não revelar que existe. */
public class NaoEncontradoException extends NegocioException {

    public NaoEncontradoException() {
        this("Recurso não encontrado.");
    }

    public NaoEncontradoException(String message) {
        super(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", message);
    }
}
