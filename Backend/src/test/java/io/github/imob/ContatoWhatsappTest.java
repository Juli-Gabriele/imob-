package io.github.imob;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.service.AtendimentoService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Contato pelo WhatsApp a partir das partes gravadas na negociação e no imóvel: quem fala com
 * quem, telefone ausente ou inválido, imóvel sem corretor e tentativas de acesso indevido.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ContatoWhatsappTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper json;

    @Autowired
    private AtendimentoService atendimentoService;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("Cliente, corretor e proprietário recebem só os contatos das suas relações")
    void contatosPorPapel() throws Exception {
        // ---------- Contas: cliente e corretor com telefone, proprietário sem ----------
        long clienteId = chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"wa-cliente@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Clara Cliente","telefone":"21987654321"}}
                """, 201).get("id").asLong();
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"PROPRIETARIO","email":"wa-dono@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "proprietario":{"tipoPessoa":"PF","nomeRazao":"Pedro Proprietário","cpf":"123.456.789-09"}}
                """, 201);
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"wa-invalido@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Tel Errado","telefone":"12345"}}
                """, 400); // telefone validado na entrada
        String admin = login("admin@teste.local", "Admin12345");
        long corretorId = chamar(HttpMethod.POST, "/api/v1/admin/users", admin, """
                {"papel":"CORRETOR","email":"wa-corretor@teste.local","senha":"Senha1234",
                 "corretor":{"nome":"Caio Corretor","cpf":"987.654.321-00","telefone":"(11) 98888-7777",
                 "creci":"654321","creciUf":"SP"}}
                """, 201).get("id").asLong();
        chamar(HttpMethod.POST, "/api/v1/admin/users", admin, """
                {"papel":"CORRETOR","email":"wa-outro-corretor@teste.local","senha":"Senha1234",
                 "corretor":{"nome":"Olga Outra","cpf":"246.813.579-28","creci":"111222","creciUf":"SP"}}
                """, 201);

        String cliente = login("wa-cliente@teste.local", "Senha1234");
        String dono = login("wa-dono@teste.local", "Senha1234");
        String corretor = login("wa-corretor@teste.local", "Senha1234");
        String outroCorretor = login("wa-outro-corretor@teste.local", "Senha1234");

        // ---------- Imóveis: um com corretor responsável, outro sem ----------
        long imovelId = novoImovel(dono, "Casa com quintal");
        long semCorretorId = novoImovel(dono, "Sala comercial");
        chamar(HttpMethod.PATCH, "/api/v1/admin/properties/" + imovelId + "/broker", admin,
                "{\"corretorId\":" + corretorId + "}", 200);

        // ---------- Negociação criada pelo corretor a partir do atendimento ----------
        Atendimento atendimento = atendimentoService.garantir(clienteId, corretorId, Atendimento.Origem.ATRIBUICAO_ADMIN);
        long negociacaoId = chamar(HttpMethod.POST, "/api/v1/negotiations", corretor, """
                {"atendimentoId":%d,"propertyId":%d,"tipo":"ALUGUEL"}
                """.formatted(atendimento.getId(), imovelId), 201).get("id").asLong();
        String contatos = "/api/v1/negotiations/" + negociacaoId + "/contacts";

        // 1. Cliente → corretor (telefone com máscara vira 55 + DDD + número)
        JsonNode doCliente = chamar(HttpMethod.GET, contatos, cliente, null, 200);
        assertThat(doCliente.size()).isEqualTo(1);
        assertThat(doCliente.get(0).get("papel").asString()).isEqualTo("CORRETOR");
        assertThat(doCliente.get(0).get("nome").asString()).isEqualTo("Caio Corretor");
        assertThat(doCliente.get(0).get("situacao").asString()).isEqualTo("DISPONIVEL");
        assertThat(doCliente.get(0).get("link").asString()).startsWith("https://wa.me/5511988887777?text=");

        // 2 e 3. Corretor → cliente e proprietário (5. proprietário sem telefone: sem link)
        JsonNode doCorretor = chamar(HttpMethod.GET, contatos, corretor, null, 200);
        assertThat(doCorretor.size()).isEqualTo(2);
        assertThat(doCorretor.get(0).get("papel").asString()).isEqualTo("CLIENTE");
        assertThat(doCorretor.get(0).get("link").asString()).startsWith("https://wa.me/5521987654321?text=");
        assertThat(doCorretor.get(1).get("papel").asString()).isEqualTo("PROPRIETARIO");
        assertThat(doCorretor.get(1).get("situacao").asString()).isEqualTo("SEM_TELEFONE");
        assertThat(doCorretor.get(1).has("link")).isFalse();

        // 4. Proprietário → corretor, na negociação e na área de imóveis; nunca o contato do cliente
        JsonNode doDono = chamar(HttpMethod.GET, contatos, dono, null, 200);
        assertThat(doDono.size()).isEqualTo(1);
        assertThat(doDono.get(0).get("papel").asString()).isEqualTo("CORRETOR");
        JsonNode corretorDoImovel = chamar(HttpMethod.GET,
                "/api/v1/owners/me/properties/" + imovelId + "/broker-contact", dono, null, 200);
        assertThat(corretorDoImovel.get("link").asString()).startsWith("https://wa.me/5511988887777?text=");
        JsonNode semCorretor = chamar(HttpMethod.GET,
                "/api/v1/owners/me/properties/" + semCorretorId + "/broker-contact", dono, null, 200);
        assertThat(semCorretor.get("situacao").asString()).isEqualTo("NAO_ASSOCIADO");
        assertThat(semCorretor.has("link")).isFalse();

        // 5. Telefone gravado fora do padrão (dado legado) não gera link
        jdbc.update("update cliente set telefone = '123' where id = ?", clienteId);
        assertThat(chamar(HttpMethod.GET, contatos, corretor, null, 200).get(0).get("situacao").asString())
                .isEqualTo("TELEFONE_INVALIDO");

        // 6. Sem autorização
        chamar(HttpMethod.GET, contatos, null, null, 401);
        chamar(HttpMethod.GET, contatos, outroCorretor, null, 404); // não é o responsável
        chamar(HttpMethod.GET, contatos, intruso(), null, 404); // não é parte
        chamar(HttpMethod.GET, contatos, admin, null, 403);
        chamar(HttpMethod.GET, "/api/v1/negotiations/999999/contacts", cliente, null, 404);
        chamar(HttpMethod.GET, "/api/v1/owners/me/properties/" + imovelId + "/broker-contact", cliente, null, 403);
        chamar(HttpMethod.GET, "/api/v1/owners/me/properties/" + imovelId + "/broker-contact", outroDono(), null, 404);
    }

    // ---------- Apoio ----------

    private long novoImovel(String dono, String titulo) throws Exception {
        long cidade = chamar(HttpMethod.GET, "/api/v1/catalog/cities?q=paulo&uf=SP", null, null, 200)
                .get("content").get(0).get("id").asLong();
        long bairro = chamar(HttpMethod.GET, "/api/v1/catalog/cities/" + cidade + "/neighborhoods", null, null, 200)
                .get(0).get("id").asLong();
        return chamar(HttpMethod.POST, "/api/v1/properties", dono, """
                {"tipoId":1,"titulo":"%s","descricao":"Imóvel para teste de contato","venda":false,"aluguel":true,
                 "valorAluguel":2500,"cep":"05433-000","bairroId":%d,"logradouro":"Rua Teste","numero":"10",
                 "areaTotal":80,"quartos":2,"banheiros":1,"vagas":1}
                """.formatted(titulo, bairro), 201).get("id").asLong();
    }

    private String intruso() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"wa-intruso@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Ivo Intruso","telefone":"11977776666"}}
                """, 201);
        return login("wa-intruso@teste.local", "Senha1234");
    }

    private String outroDono() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"PROPRIETARIO","email":"wa-outro-dono@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "proprietario":{"tipoPessoa":"PF","nomeRazao":"Otto Dono","cpf":"135.792.468-28"}}
                """, 201);
        return login("wa-outro-dono@teste.local", "Senha1234");
    }

    private String login(String email, String senha) throws Exception {
        return chamar(HttpMethod.POST, "/api/v1/auth/login", null,
                "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}", 200).get("accessToken").asString();
    }

    private JsonNode chamar(HttpMethod metodo, String url, String token, String corpo, int statusEsperado) throws Exception {
        MockHttpServletRequestBuilder b = metodo == HttpMethod.GET ? get(url) : request(metodo, url);
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        if (corpo != null) {
            b.contentType(MediaType.APPLICATION_JSON).content(corpo);
        }
        MvcResult r = mvc.perform(b).andReturn();
        String resposta = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus())
                .as("%s %s → %s", metodo, url, resposta)
                .isEqualTo(statusEsperado);
        return resposta.isBlank() ? json.createObjectNode() : json.readTree(resposta);
    }
}
