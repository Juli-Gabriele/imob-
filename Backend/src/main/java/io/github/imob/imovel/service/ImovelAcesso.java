package io.github.imob.imovel.service;

import io.github.imob.imovel.model.Imovel;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.security.UsuarioLogado;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Checagem de posse do imóvel (seção 3): admin, o proprietário dono ou o corretor
 * responsável. Para os demais, o recurso "não existe" (404).
 */
@Component
public class ImovelAcesso {

    public boolean podeGerenciar(UsuarioLogado u, Imovel i) {
        if (u == null) {
            return false;
        }
        return u.admin()
                || (u.proprietario() && Objects.equals(i.proprietarioId(), u.id()))
                || (u.corretor() && Objects.equals(i.corretorId(), u.id()));
    }

    public void exigirGestao(UsuarioLogado u, Imovel i) {
        if (!podeGerenciar(u, i)) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
    }

    public boolean corretorVinculado(UsuarioLogado u, Imovel i) {
        return u != null && u.corretor() && Objects.equals(i.corretorId(), u.id());
    }

    public boolean dono(UsuarioLogado u, Imovel i) {
        return u != null && u.proprietario() && Objects.equals(i.proprietarioId(), u.id());
    }
}
