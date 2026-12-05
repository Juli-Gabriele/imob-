package io.github.imob.shared.validation;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DocumentosTest {

    @Test
    void cpf() {
        assertThat(Documentos.cpfValido("529.982.247-25")).isTrue();
        assertThat(Documentos.cpfValido("52998224725")).isTrue();
        assertThat(Documentos.cpfValido("52998224724")).isFalse();
        assertThat(Documentos.cpfValido("11111111111")).isFalse();
        assertThat(Documentos.cpfValido("123")).isFalse();
    }

    @Test
    void cnpj() {
        assertThat(Documentos.cnpjValido("11.222.333/0001-81")).isTrue();
        assertThat(Documentos.cnpjValido("11222333000182")).isFalse();
        assertThat(Documentos.cnpjValido("00000000000000")).isFalse();
    }

    @Test
    void telefone() {
        assertThat(Documentos.telefoneValido("(11) 99999-0000")).isTrue();
        assertThat(Documentos.telefoneValido("1133334444")).isTrue();
        assertThat(Documentos.telefoneValido("11899990000")).isFalse(); // celular sem o 9
        assertThat(Documentos.telefoneValido("0199990000")).isFalse(); // DDD inválido
        assertThat(Documentos.telefoneValido("999990000")).isFalse(); // sem DDD
    }

    @Test
    void whatsapp() {
        assertThat(Documentos.whatsapp("(11) 99999-0000")).isEqualTo("5511999990000");
        assertThat(Documentos.whatsapp("+55 11 3333-4444")).isEqualTo("551133334444");
        assertThat(Documentos.whatsapp("12345")).isNull();
        assertThat(Documentos.whatsapp(null)).isNull();
    }

    @Test
    void cep() {
        assertThat(Documentos.cepValido("05422-010")).isTrue();
        assertThat(Documentos.cepValido("0542201")).isFalse();
    }
}
