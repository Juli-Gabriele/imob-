package io.github.imob.shared.exception;

/** Transição fora da máquina de estado (seção 5): 409 TRANSICAO_INVALIDA. */
public class TransicaoInvalidaException extends ConflitoException {

    public TransicaoInvalidaException(Enum<?> de, Enum<?> para) {
        super("TRANSICAO_INVALIDA", "Não é possível passar de " + de + " para " + para + ".");
    }

    public TransicaoInvalidaException(String message) {
        super("TRANSICAO_INVALIDA", message);
    }
}
