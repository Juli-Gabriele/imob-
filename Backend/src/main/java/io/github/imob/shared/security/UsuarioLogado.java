package io.github.imob.shared.security;

import io.github.imob.usuario.model.Papel;

import java.util.Set;

/**
 * Usuário autenticado na requisição. Injetado nos controllers com
 * {@code @AuthenticationPrincipal UsuarioLogado usuario}.
 */
public record UsuarioLogado(Long id, Set<Papel> papeis) {

    public boolean tem(Papel papel) {
        return papeis.contains(papel);
    }

    public boolean admin() {
        return tem(Papel.ADMIN);
    }

    public boolean corretor() {
        return tem(Papel.CORRETOR);
    }

    public boolean cliente() {
        return tem(Papel.CLIENTE);
    }

    public boolean proprietario() {
        return tem(Papel.PROPRIETARIO);
    }
}
