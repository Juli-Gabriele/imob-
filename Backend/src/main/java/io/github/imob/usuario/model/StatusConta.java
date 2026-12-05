package io.github.imob.usuario.model;

public enum StatusConta {
    /** Lead cadastrado pelo corretor, ainda sem senha. */
    PENDENTE_ATIVACAO,
    ATIVA,
    /** Desativada pelo próprio usuário. */
    INATIVA,
    /** Bloqueada por admin. */
    BLOQUEADA,
    /** Exclusão LGPD. */
    ANONIMIZADA
}
