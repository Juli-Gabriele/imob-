package io.github.imob.usuario.model;

/** Papéis de uma conta (seção 2). CORRETOR e ADMIN não se combinam com outros. */
public enum Papel {
    CLIENTE,
    PROPRIETARIO,
    CORRETOR,
    ADMIN;

    public boolean exclusivo() {
        return this == CORRETOR || this == ADMIN;
    }

    public String authority() {
        return "ROLE_" + name();
    }
}
