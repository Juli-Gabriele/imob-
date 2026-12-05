package io.github.imob.shared.security;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** RNF16: 10 tentativas de login por minuto por IP; a 11ª recebe 429. */
@SpringBootTest(properties = "imob.rate-limit.enabled=true")
@AutoConfigureMockMvc
class RateLimitTest {

    @Autowired
    private MockMvc mvc;

    @Test
    @DisplayName("A 11ª tentativa de login no mesmo minuto recebe 429 LIMITE_REQUISICOES")
    void limitaLogin() throws Exception {
        for (int i = 0; i < 10; i++) {
            int status = login().getResponse().getStatus();
            assertThat(status).isEqualTo(401);
        }
        var bloqueada = login().getResponse();
        assertThat(bloqueada.getStatus()).isEqualTo(429);
        assertThat(bloqueada.getContentAsString()).contains("LIMITE_REQUISICOES");
    }

    private org.springframework.test.web.servlet.MvcResult login() throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"ninguem@teste.local\",\"senha\":\"qualquer1\"}")).andReturn();
    }
}
