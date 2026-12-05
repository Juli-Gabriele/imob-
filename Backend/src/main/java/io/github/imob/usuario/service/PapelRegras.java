package io.github.imob.usuario.service;

import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.Usuario;

import java.util.EnumSet;
import java.util.Set;

/** Regras de combinação de papéis (seção 2.1, RN01). Usadas pelos módulos de cada perfil. */
public final class PapelRegras {

    private PapelRegras() {
    }

    /** Todo usuário tem pelo menos um papel; CORRETOR e ADMIN não se combinam com outros. */
    public static void validarCombinacao(Set<Papel> papeis) {
        if (papeis.isEmpty()) {
            throw new RegraNegocioException("PAPEIS_INVALIDOS", "Todo usuário tem pelo menos um papel.");
        }
        boolean temExclusivo = papeis.stream().anyMatch(Papel::exclusivo);
        if (temExclusivo && papeis.size() > 1) {
            throw new RegraNegocioException("PAPEIS_INVALIDOS", "CORRETOR e ADMIN não se combinam com outros papéis.");
        }
    }

    /** Antes de criar um perfil: o papel ainda não existe e a combinação resultante é válida. */
    public static void validarNovoPapel(Usuario usuario, Papel papel) {
        if (usuario.tem(papel)) {
            throw new ConflitoException("PAPEL_JA_ATIVO", "A conta já tem o papel " + papel + ".");
        }
        Set<Papel> futuros = EnumSet.of(papel);
        futuros.addAll(usuario.getPapeis());
        validarCombinacao(futuros);
    }
}
