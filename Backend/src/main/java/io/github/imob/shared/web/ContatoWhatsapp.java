package io.github.imob.shared.web;

import io.github.imob.shared.validation.Documentos;
import io.github.imob.usuario.model.Papel;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Contato de uma parte para conversa externa no WhatsApp. O link {@code https://wa.me/} só é
 * gerado com telefone válido; nos demais casos a {@code situacao} diz o motivo. O wa.me abre o
 * aplicativo no celular e oferece o WhatsApp Web no computador.
 */
public record ContatoWhatsapp(Papel papel, String nome, Situacao situacao, String link) {

    public enum Situacao { DISPONIVEL, SEM_TELEFONE, TELEFONE_INVALIDO, NAO_ASSOCIADO }

    public static ContatoWhatsapp de(Papel papel, String nome, String telefone, String mensagem) {
        if (telefone == null || telefone.isBlank()) {
            return new ContatoWhatsapp(papel, nome, Situacao.SEM_TELEFONE, null);
        }
        String numero = Documentos.whatsapp(telefone);
        if (numero == null) {
            return new ContatoWhatsapp(papel, nome, Situacao.TELEFONE_INVALIDO, null);
        }
        String texto = URLEncoder.encode(mensagem, StandardCharsets.UTF_8).replace("+", "%20");
        return new ContatoWhatsapp(papel, nome, Situacao.DISPONIVEL, "https://wa.me/" + numero + "?text=" + texto);
    }

    /** Ninguém com esse papel está vinculado (ex.: negociação ou imóvel sem corretor responsável). */
    public static ContatoWhatsapp naoAssociado(Papel papel) {
        return new ContatoWhatsapp(papel, null, Situacao.NAO_ASSOCIADO, null);
    }
}
