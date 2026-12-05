package io.github.imob.shared.validation;

import io.github.imob.shared.persistence.Textos;

/** Validação dos dígitos verificadores de CPF e CNPJ e do formato do CEP e do telefone. */
public final class Documentos {

    private Documentos() {
    }

    public static boolean cpfValido(String valor) {
        String cpf = Textos.somenteDigitos(valor);
        if (cpf == null || cpf.length() != 11 || cpf.chars().distinct().count() == 1) {
            return false;
        }
        return digito(cpf, 9, 10) == cpf.charAt(9) - '0' && digito(cpf, 10, 11) == cpf.charAt(10) - '0';
    }

    public static boolean cnpjValido(String valor) {
        String cnpj = Textos.somenteDigitos(valor);
        if (cnpj == null || cnpj.length() != 14 || cnpj.chars().distinct().count() == 1) {
            return false;
        }
        int[] pesos1 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
        int[] pesos2 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
        return digitoCnpj(cnpj, pesos1) == cnpj.charAt(12) - '0' && digitoCnpj(cnpj, pesos2) == cnpj.charAt(13) - '0';
    }

    public static boolean cepValido(String valor) {
        String cep = Textos.somenteDigitos(valor);
        return cep != null && cep.length() == 8;
    }

    /** Telefone brasileiro com DDD: 10 dígitos (fixo) ou 11 (celular, começando com 9). Mesma regra do front-end. */
    public static boolean telefoneValido(String valor) {
        String tel = Textos.somenteDigitos(valor);
        return tel != null && tel.matches("[1-9]{2}(9\\d{8}|[2-8]\\d{7})");
    }

    /**
     * Número no formato do WhatsApp (55 + DDD + número, só dígitos) ou {@code null} se o
     * telefone for inválido. Aceita o código do país já informado (+55).
     */
    public static String whatsapp(String valor) {
        String tel = Textos.somenteDigitos(valor);
        if (tel != null && (tel.length() == 12 || tel.length() == 13) && tel.startsWith("55")) {
            tel = tel.substring(2);
        }
        return telefoneValido(tel) ? "55" + tel : null;
    }

    private static int digito(String cpf, int tamanho, int pesoInicial) {
        int soma = 0;
        for (int i = 0; i < tamanho; i++) {
            soma += (cpf.charAt(i) - '0') * (pesoInicial - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }

    private static int digitoCnpj(String cnpj, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (cnpj.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
