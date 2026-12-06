package io.github.imob;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.TemporalAdjusters;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Fluxo completo pela API: cadastro, aprovação de anúncio, busca, favoritos, preferências,
 * visita, proposta com contraproposta, aceitação, negociação e conclusão — além das
 * checagens de acesso (401, 403, 404) e da rotação do refresh token.
 */
@SpringBootTest
@AutoConfigureMockMvc
class FluxoPrincipalTest {

    private static final ZoneId SP = ZoneId.of("America/Sao_Paulo");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JsonMapper json;

    @Test
    @DisplayName("Do cadastro à conclusão da negociação")
    void fluxoCompleto() throws Exception {
        // ---------- Contas ----------
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"cliente@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Carla Cliente","cpf":"529.982.247-25","telefone":"11999990000"}}
                """, 201);
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"PROPRIETARIO","email":"dono@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "proprietario":{"tipoPessoa":"PF","nomeRazao":"Paulo Proprietário","cpf":"111.444.777-35"}}
                """, 201);
        String admin = login("admin@teste.local", "Admin12345");
        JsonNode corretor = chamar(HttpMethod.POST, "/api/v1/admin/users", admin, """
                {"papel":"CORRETOR","email":"corretor@teste.local","senha":"Senha1234",
                 "corretor":{"nome":"Rita Corretora","cpf":"390.533.447-05","creci":"123456","creciUf":"SP"}}
                """, 201);
        long corretorId = corretor.get("id").asLong();

        String cliente = login("cliente@teste.local", "Senha1234");
        String dono = login("dono@teste.local", "Senha1234");
        String rita = login("corretor@teste.local", "Senha1234");
        long donoId = chamar(HttpMethod.GET, "/api/v1/users/me", dono, null, 200).get("id").asLong();

        // ---------- Imóvel ----------
        long cidadeSp = chamar(HttpMethod.GET, "/api/v1/catalog/cities?q=paulo&uf=SP", null, null, 200)
                .get("content").get(0).get("id").asLong();
        long vilaMadalena = 0;
        for (JsonNode b : chamar(HttpMethod.GET, "/api/v1/catalog/cities/" + cidadeSp + "/neighborhoods", null, null, 200)) {
            if (b.get("nome").asString().equals("Vila Madalena")) {
                vilaMadalena = b.get("id").asLong();
            }
        }
        long pinheiros = chamar(HttpMethod.POST, "/api/v1/catalog/cities/" + cidadeSp + "/neighborhoods", dono,
                "{\"nome\":\"pinheiros\"}", 201).get("id").asLong();

        JsonNode imovel = chamar(HttpMethod.POST, "/api/v1/properties", dono, """
                {"tipoId":1,"titulo":"Apartamento na Vila Madalena","descricao":"2 quartos perto do metrô",
                 "venda":false,"aluguel":true,"valorAluguel":3300,"condominio":600,"cep":"05433-000",
                 "bairroId":%d,"logradouro":"Rua Harmonia","numero":"100","areaTotal":70,"areaConstruida":65,
                 "quartos":2,"suites":1,"banheiros":2,"vagas":1,"caracteristicas":[4,6]}
                """.formatted(vilaMadalena), 201);
        long imovelId = imovel.get("id").asLong();
        assertThat(imovel.get("statusAprovacao").asString()).isEqualTo("RASCUNHO");

        chamar(HttpMethod.POST, "/api/v1/properties/" + imovelId + "/submit", dono, null, 422); // sem imagem
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        MvcResult upload = mvc.perform(multipart("/api/v1/properties/" + imovelId + "/images")
                        .file(new MockMultipartFile("arquivo", "foto.png", "image/png", png))
                        .header("Authorization", "Bearer " + dono))
                .andReturn();
        assertThat(upload.getResponse().getStatus()).isEqualTo(201);
        MvcResult falso = mvc.perform(multipart("/api/v1/properties/" + imovelId + "/images")
                        .file(new MockMultipartFile("arquivo", "foto.png", "image/png", "nao sou imagem".getBytes()))
                        .header("Authorization", "Bearer " + dono))
                .andReturn();
        assertThat(falso.getResponse().getStatus()).isEqualTo(415);

        chamar(HttpMethod.POST, "/api/v1/properties/" + imovelId + "/submit", dono, null, 200);
        chamar(HttpMethod.PATCH, "/api/v1/admin/properties/" + imovelId + "/approve", admin, null, 422); // não verificado
        chamar(HttpMethod.PATCH, "/api/v1/admin/owners/" + donoId + "/verification", admin,
                "{\"verificacao\":\"VERIFICADO\"}", 200);
        JsonNode aprovado = chamar(HttpMethod.PATCH, "/api/v1/admin/properties/" + imovelId + "/approve", admin, null, 200);
        assertThat(aprovado.get("dispAluguel").asString()).isEqualTo("DISPONIVEL");
        chamar(HttpMethod.PATCH, "/api/v1/admin/properties/" + imovelId + "/broker", admin,
                "{\"corretorId\":" + corretorId + "}", 200);

        // ---------- Busca pública e visibilidade do endereço ----------
        JsonNode busca = chamar(HttpMethod.GET, "/api/v1/properties?finalidade=ALUGUEL&cidadeId=" + cidadeSp
                + "&precoMax=4000&sort=preco,asc", null, null, 200);
        assertThat(busca.get("totalElements").asLong()).isEqualTo(1);
        JsonNode publico = chamar(HttpMethod.GET, "/api/v1/properties/" + imovelId, null, null, 200);
        assertThat(publico.get("localizacao").has("logradouro")).isFalse();
        assertThat(publico.has("proprietarioId")).isFalse();

        // ---------- Favoritos (idempotente) ----------
        chamar(HttpMethod.PUT, "/api/v1/clients/me/favorites/" + imovelId, cliente, null, 204);
        chamar(HttpMethod.PUT, "/api/v1/clients/me/favorites/" + imovelId, cliente, null, 204);
        assertThat(chamar(HttpMethod.GET, "/api/v1/clients/me/favorites", cliente, null, 200)
                .get("totalElements").asLong()).isEqualTo(1);

        // ---------- Compatibilidade: exemplo da seção 6.4 dá 70 ----------
        chamar(HttpMethod.GET, "/api/v1/clients/me/recommendations", cliente, null, 404);
        chamar(HttpMethod.PUT, "/api/v1/clients/me/preferences", cliente, """
                {"finalidade":"ALUGUEL","tipos":[1],"bairros":[%d],"precoAluguelMin":2000,"precoAluguelMax":3000,
                 "quartosMin":2,"quartosMax":2}
                """.formatted(pinheiros), 200);
        JsonNode recomendacoes = chamar(HttpMethod.GET, "/api/v1/clients/me/recommendations", cliente, null, 200);
        assertThat(recomendacoes.get("content").get(0).get("nota").asInt()).isEqualTo(70);

        // ---------- Visita ----------
        ZonedDateTime segunda = LocalDate.now(SP).with(TemporalAdjusters.next(DayOfWeek.MONDAY)).atTime(10, 0).atZone(SP);
        JsonNode visita = chamar(HttpMethod.POST, "/api/v1/visits", cliente, """
                {"propertyId":%d,"inicio":"%s"}
                """.formatted(imovelId, segunda.toOffsetDateTime()), 201);
        long visitaId = visita.get("id").asLong();
        chamar(HttpMethod.POST, "/api/v1/visits", cliente, """
                {"propertyId":%d,"inicio":"%s"}
                """.formatted(imovelId, segunda.plusHours(2).toOffsetDateTime()), 409); // 1 visita ativa por imóvel
        chamar(HttpMethod.PATCH, "/api/v1/visits/" + visitaId + "/confirm", cliente, null, 404); // cliente não confirma
        assertThat(chamar(HttpMethod.PATCH, "/api/v1/visits/" + visitaId + "/confirm", rita, null, 200)
                .get("status").asString()).isEqualTo("CONFIRMADA");
        JsonNode aposVisita = chamar(HttpMethod.GET, "/api/v1/properties/" + imovelId, cliente, null, 200);
        assertThat(aposVisita.get("localizacao").get("logradouro").asString()).isEqualTo("Rua Harmonia");

        // ---------- Proposta, contraproposta e aceitação ----------
        JsonNode proposta = chamar(HttpMethod.POST, "/api/v1/proposals", cliente, """
                {"propertyId":%d,"tipo":"ALUGUEL","valor":3000,"condicoes":"Contrato de 30 meses"}
                """.formatted(imovelId), 201);
        long propostaId = proposta.get("id").asLong();
        assertThat(proposta.get("status").asString()).isEqualTo("ENVIADA");
        chamar(HttpMethod.POST, "/api/v1/proposals", cliente, """
                {"propertyId":%d,"tipo":"ALUGUEL","valor":3100}
                """.formatted(imovelId), 409); // 1 em andamento por imóvel e tipo
        chamar(HttpMethod.PATCH, "/api/v1/proposals/" + propostaId + "/accept", dono, null, 409); // ainda ENVIADA
        chamar(HttpMethod.PATCH, "/api/v1/proposals/" + propostaId + "/forward", rita, null, 200);
        JsonNode vistaPeloDono = chamar(HttpMethod.GET, "/api/v1/proposals/" + propostaId, dono, null, 200);
        assertThat(vistaPeloDono.get("proposta").has("clienteContato")).isFalse(); // RN22
        chamar(HttpMethod.PATCH, "/api/v1/proposals/" + propostaId + "/accept", rita, null, 403); // corretor não decide

        JsonNode contra = chamar(HttpMethod.POST, "/api/v1/proposals/" + propostaId + "/counter", dono, """
                {"valor":3200,"condicoes":"Contrato de 30 meses, reajuste anual"}
                """, 201);
        long contraId = contra.get("id").asLong();
        assertThat(contra.get("autor").asString()).isEqualTo("PROPRIETARIO");
        JsonNode aceita = chamar(HttpMethod.PATCH, "/api/v1/proposals/" + contraId + "/accept", cliente, null, 200);
        assertThat(aceita.get("status").asString()).isEqualTo("ACEITA");
        JsonNode cadeia = chamar(HttpMethod.GET, "/api/v1/proposals/" + contraId, cliente, null, 200);
        assertThat(cadeia.get("cadeia").size()).isEqualTo(2);
        assertThat(chamar(HttpMethod.GET, "/api/v1/properties/" + imovelId, dono, null, 200)
                .get("dispAluguel").asString()).isEqualTo("EM_NEGOCIACAO");
        chamar(HttpMethod.POST, "/api/v1/properties/" + imovelId + "/withdraw", dono, null, 422); // RN21

        // ---------- Negociação ----------
        JsonNode negociacoes = chamar(HttpMethod.GET, "/api/v1/negotiations", rita, null, 200);
        JsonNode negociacao = negociacoes.get("content").get(0);
        long negociacaoId = negociacao.get("id").asLong();
        assertThat(negociacao.get("etapa").asString()).isEqualTo("NEGOCIACAO_CONDICOES");
        chamar(HttpMethod.PATCH, "/api/v1/negotiations/" + negociacaoId + "/complete", rita,
                "{\"valorFinal\":3200}", 422); // etapa errada
        chamar(HttpMethod.POST, "/api/v1/negotiations/" + negociacaoId + "/notes", rita,
                "{\"observacao\":\"Cliente pediu desconto no primeiro mês\"}", 201);
        chamar(HttpMethod.PATCH, "/api/v1/negotiations/" + negociacaoId + "/stage", rita,
                "{\"etapa\":\"DOCUMENTACAO\",\"observacao\":\"Documentos recebidos\"}", 200);
        chamar(HttpMethod.PATCH, "/api/v1/negotiations/" + negociacaoId + "/complete", dono,
                "{\"valorFinal\":3200}", 403); // proprietário não conclui sozinho
        chamar(HttpMethod.PATCH, "/api/v1/negotiations/" + negociacaoId + "/complete", rita,
                "{\"valorFinal\":3200}", 422); // sem contrato assinado

        // ---------- Análise de documentos e contrato ----------
        String base = "/api/v1/negotiations/" + negociacaoId;
        JsonNode dossie = chamar(HttpMethod.GET, base + "/contract", cliente, null, 200);
        assertThat(dossie.get("analises").size()).isEqualTo(6); // aluguel
        assertThat(dossie.get("podeEmitir").asBoolean()).isFalse();
        chamar(HttpMethod.POST, base + "/contract", rita,
                "{\"valor\":3200,\"dataInicio\":\"2027-01-01\",\"prazoMeses\":30}", 422); // análises pendentes
        chamar(HttpMethod.PUT, base + "/analyses/COMPROVANTE_RENDA", dono, "{\"status\":\"APROVADO\"}", 403);
        chamar(HttpMethod.PUT, base + "/analyses/ANALISE_CREDITO", rita, "{\"status\":\"APROVADO\"}", 422); // só compra
        chamar(HttpMethod.PUT, base + "/analyses/COMPROVANTE_RENDA", rita, "{\"status\":\"REPROVADO\"}", 422); // sem motivo
        for (JsonNode a : dossie.get("analises")) {
            chamar(HttpMethod.PUT, base + "/analyses/" + a.get("tipo").asString(), rita,
                    "{\"status\":\"APROVADO\",\"observacao\":\"Conferido\"}", 200);
        }
        chamar(HttpMethod.POST, base + "/contract", rita, "{\"valor\":3200}", 422); // locação sem prazo
        JsonNode emitido = chamar(HttpMethod.POST, base + "/contract", rita,
                "{\"valor\":3200,\"dataInicio\":\"2027-01-01\",\"prazoMeses\":30,\"clausulas\":\"Reajuste anual pelo IGP-M\"}", 201);
        assertThat(emitido.get("contrato").get("status").asString()).isEqualTo("AGUARDANDO_ASSINATURAS");
        chamar(HttpMethod.PATCH, base + "/contract/sign", cliente, "{\"parte\":\"PROPRIETARIO\"}", 403);
        chamar(HttpMethod.PATCH, base + "/contract/sign", cliente, "{\"parte\":\"CLIENTE\"}", 200);
        chamar(HttpMethod.PATCH, base + "/contract/sign", cliente, "{\"parte\":\"CLIENTE\"}", 409);
        chamar(HttpMethod.PATCH, base + "/contract/sign", rita, "{\"parte\":\"PROPRIETARIO\"}", 200); // presencial
        JsonNode assinado = chamar(HttpMethod.PATCH, base + "/contract/sign", rita, "{\"parte\":\"CORRETOR\"}", 200);
        assertThat(assinado.get("contrato").get("status").asString()).isEqualTo("ASSINADO");
        assertThat(chamar(HttpMethod.GET, "/api/v1/contracts", rita, null, 200).get("totalElements").asLong()).isOne();
        JsonNode concluida = chamar(HttpMethod.PATCH, "/api/v1/negotiations/" + negociacaoId + "/complete", rita,
                "{\"valorFinal\":3200}", 200);
        assertThat(concluida.get("status").asString()).isEqualTo("CONCLUIDA");
        JsonNode historicoCliente = chamar(HttpMethod.GET, "/api/v1/negotiations/" + negociacaoId, cliente, null, 200);
        for (JsonNode h : historicoCliente.get("historico")) {
            assertThat(h.get("interna").asBoolean()).isFalse(); // observação interna escondida da parte
        }
        assertThat(chamar(HttpMethod.GET, "/api/v1/properties/" + imovelId, dono, null, 200)
                .get("dispAluguel").asString()).isEqualTo("ALUGADO");
        assertThat(chamar(HttpMethod.GET, "/api/v1/properties?finalidade=ALUGUEL", null, null, 200)
                .get("totalElements").asLong()).isZero();

        // ---------- Disponibilidade marcada pelo corretor (negócio fora da plataforma) ----------
        String disponibilidade = "/api/v1/properties/" + imovelId + "/availability";
        chamar(HttpMethod.PATCH, disponibilidade, rita, "{\"finalidade\":\"ALUGUEL\",\"status\":\"DISPONIVEL\"}", 200); // fim da locação
        chamar(HttpMethod.PATCH, disponibilidade, dono,
                "{\"finalidade\":\"ALUGUEL\",\"status\":\"EM_NEGOCIACAO\",\"motivo\":\"Interessado direto\"}", 403);
        chamar(HttpMethod.PATCH, disponibilidade, rita, "{\"finalidade\":\"ALUGUEL\",\"status\":\"EM_NEGOCIACAO\"}", 422); // sem motivo
        chamar(HttpMethod.PATCH, disponibilidade, rita,
                "{\"finalidade\":\"ALUGUEL\",\"status\":\"EM_NEGOCIACAO\",\"motivo\":\"Negociando com cliente da imobiliária\"}", 200);
        chamar(HttpMethod.PATCH, disponibilidade, rita, "{\"finalidade\":\"ALUGUEL\",\"status\":\"VENDIDO\",\"motivo\":\"x\"}", 409);
        assertThat(chamar(HttpMethod.PATCH, disponibilidade, rita,
                "{\"finalidade\":\"ALUGUEL\",\"status\":\"ALUGADO\",\"motivo\":\"Contrato assinado no escritório\"}", 200)
                .get("dispAluguel").asString()).isEqualTo("ALUGADO");

        // ---------- Acesso ----------
        chamar(HttpMethod.GET, "/api/v1/users/me", null, null, 401);
        chamar(HttpMethod.GET, "/api/v1/admin/users", cliente, null, 403);
        chamar(HttpMethod.GET, "/api/v1/proposals/" + propostaId, outroCliente(), null, 404);
        chamar(HttpMethod.DELETE, "/api/v1/users/me", cliente, null, 204); // sem negociação em andamento

        // ---------- Notificações (geradas após o commit) ----------
        assertThat(chamar(HttpMethod.GET, "/api/v1/notifications/unread-count", dono, null, 200)
                .get("count").asLong()).isPositive();
    }

    @Test
    @DisplayName("Refresh com rotação: reusar um token já rotacionado revoga a família")
    void rotacaoDoRefreshToken() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"refresh@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Rafa"}}
                """, 201);
        MvcResult login = mvc.perform(json(HttpMethod.POST, "/api/v1/auth/login", null,
                "{\"email\":\"refresh@teste.local\",\"senha\":\"Senha1234\"}")).andReturn();
        Cookie primeiro = login.getResponse().getCookie("imob_refresh");
        assertThat(primeiro).isNotNull();
        assertThat(primeiro.isHttpOnly()).isTrue();

        MvcResult renovado = mvc.perform(request(HttpMethod.POST, "/api/v1/auth/refresh").cookie(primeiro)).andReturn();
        assertThat(renovado.getResponse().getStatus()).isEqualTo(200);
        Cookie segundo = renovado.getResponse().getCookie("imob_refresh");
        assertThat(segundo.getValue()).isNotEqualTo(primeiro.getValue());

        MvcResult reuso = mvc.perform(request(HttpMethod.POST, "/api/v1/auth/refresh").cookie(primeiro)).andReturn();
        assertThat(reuso.getResponse().getStatus()).isEqualTo(401);
        MvcResult familiaRevogada = mvc.perform(request(HttpMethod.POST, "/api/v1/auth/refresh").cookie(segundo)).andReturn();
        assertThat(familiaRevogada.getResponse().getStatus()).isEqualTo(401);
    }

    @Test
    @DisplayName("Corretor se cadastra sozinho; admin não")
    void autoCadastroDeCorretor() throws Exception {
        JsonNode conta = chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CORRETOR","email":"autocorretor@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "corretor":{"nome":"Beto Corretor","cpf":"111.444.777-35","creci":"999888","creciUf":"RJ"}}
                """, 201);
        assertThat(conta.get("papeis").toString()).contains("CORRETOR");
        login("autocorretor@teste.local", "Senha1234");

        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CORRETOR","email":"semperfil@teste.local","senha":"Senha1234","aceiteTermos":true}
                """, 422);
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"ADMIN","email":"admin2@teste.local","senha":"Senha1234","aceiteTermos":true}
                """, 422);
    }

    @Test
    @DisplayName("5 senhas erradas bloqueiam o login por 15 minutos")
    void bloqueioPorTentativas() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"bloqueio@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Bia"}}
                """, 201);
        for (int i = 0; i < 5; i++) {
            chamar(HttpMethod.POST, "/api/v1/auth/login", null,
                    "{\"email\":\"bloqueio@teste.local\",\"senha\":\"errada123\"}", 401);
        }
        JsonNode erro = chamar(HttpMethod.POST, "/api/v1/auth/login", null,
                "{\"email\":\"bloqueio@teste.local\",\"senha\":\"Senha1234\"}", 401);
        assertThat(erro.get("code").asString()).isEqualTo("NAO_AUTENTICADO");
        assertThat(erro.get("detail").asString()).contains("bloqueado");
    }

    @Test
    @DisplayName("Troca de e-mail exige a senha atual e e-mail livre; o login passa a ser o novo")
    void trocaDeEmail() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"antigo@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Edu"}}
                """, 201);
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"ocupado@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Olga"}}
                """, 201);
        String token = login("antigo@teste.local", "Senha1234");

        chamar(HttpMethod.PATCH, "/api/v1/users/me/email", token,
                "{\"novoEmail\":\"novo@teste.local\",\"senhaAtual\":\"errada123\"}", 401);
        JsonNode conflito = chamar(HttpMethod.PATCH, "/api/v1/users/me/email", token,
                "{\"novoEmail\":\"Ocupado@teste.local\",\"senhaAtual\":\"Senha1234\"}", 409);
        assertThat(conflito.get("code").asString()).isEqualTo("EMAIL_JA_CADASTRADO");

        JsonNode conta = chamar(HttpMethod.PATCH, "/api/v1/users/me/email", token,
                "{\"novoEmail\":\"Novo@Teste.local\",\"senhaAtual\":\"Senha1234\"}", 200);
        assertThat(conta.get("email").asString()).isEqualTo("novo@teste.local");
        login("novo@teste.local", "Senha1234");
        chamar(HttpMethod.POST, "/api/v1/auth/login", null,
                "{\"email\":\"antigo@teste.local\",\"senha\":\"Senha1234\"}", 401);
    }

    // ---------- Apoio ----------

    private String outroCliente() throws Exception {
        chamar(HttpMethod.POST, "/api/v1/auth/register", null, """
                {"papel":"CLIENTE","email":"intruso@teste.local","senha":"Senha1234","aceiteTermos":true,
                 "cliente":{"nome":"Ivo Intruso"}}
                """, 201);
        return login("intruso@teste.local", "Senha1234");
    }

    private String login(String email, String senha) throws Exception {
        return chamar(HttpMethod.POST, "/api/v1/auth/login", null,
                "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}", 200).get("accessToken").asString();
    }

    private JsonNode chamar(HttpMethod metodo, String url, String token, String corpo, int statusEsperado) throws Exception {
        MvcResult r = mvc.perform(json(metodo, url, token, corpo)).andReturn();
        String resposta = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus())
                .as("%s %s → %s", metodo, url, resposta)
                .isEqualTo(statusEsperado);
        return resposta.isBlank() ? json.createObjectNode() : json.readTree(resposta);
    }

    private static MockHttpServletRequestBuilder json(HttpMethod metodo, String url, String token, String corpo) {
        MockHttpServletRequestBuilder b = metodo == HttpMethod.GET ? get(url) : request(metodo, url);
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        if (corpo != null) {
            b.contentType(MediaType.APPLICATION_JSON).content(corpo);
        }
        return b;
    }
}
