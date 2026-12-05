package io.github.imob.shared.persistence;

import java.text.Normalizer;
import java.util.Locale;

/** Normalização de texto para busca e compatibilidade (minúsculas, sem acento). */
public final class Textos {

    private Textos() {
    }

    public static String normalizar(String texto) {
        if (texto == null) {
            return null;
        }
        String semAcento = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    public static String somenteDigitos(String texto) {
        return texto == null ? null : texto.replaceAll("\\D", "");
    }

    /** CPF mascarado nas listagens: {@code ***.456.789-**}. */
    public static String mascararCpf(String cpf) {
        if (cpf == null || cpf.length() != 11) {
            return cpf;
        }
        return "***." + cpf.substring(3, 6) + "." + cpf.substring(6, 9) + "-**";
    }
}
