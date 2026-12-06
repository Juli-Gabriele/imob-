package io.github.imob.e2e;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;

import java.nio.file.Path;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.concurrent.ThreadLocalRandom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Fluxo de negócio completo pelas telas (CT-14, CT-05, CT-11 e CT-12 do plano de testes), com Selenium:
 * <ol>
 *   <li>o proprietário cadastra um imóvel com foto, escolhe o corretor e envia para aprovação;</li>
 *   <li>o corretor aprova e o imóvel aparece na busca;</li>
 *   <li>um cliente novo se cadastra, agenda visita e faz uma proposta;</li>
 *   <li>o proprietário confirma a visita; o corretor encaminha a proposta e o proprietário aceita;</li>
 *   <li>o corretor avança a negociação e a conclui.</li>
 * </ol>
 * ATENÇÃO: este teste GRAVA dados no banco (um imóvel e um cliente novos, com visita, proposta e
 * negociação concluída). Cada execução usa nomes únicos, então pode ser repetido, mas os registros ficam
 * no banco. Os testes dependem um do outro e rodam na ordem; rode a classe inteira.
 */
@Tag("e2e")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@DisplayName("Selenium: fluxo de negócio completo")
class FluxoNegocioSeleniumTest extends SeleniumBase {

    private static final String CODIGO = String.valueOf(System.currentTimeMillis() % 1_000_000);
    private static final String TITULO = "Casa teste Selenium " + CODIGO;
    private static final String CLIENTE_NOME = "Cliente Selenium " + CODIGO;
    private static final String CLIENTE_EMAIL = "cliente.selenium." + CODIGO + "@imob.local";
    private static final String CLIENTE_SENHA = "Teste1234";
    private static final Path FOTO = Path.of("src/test/resources/e2e/casa-teste.jpg").toAbsolutePath();

    private static String urlDoImovel;
    private static boolean etapaAnteriorOk = true;

    @Test
    @Order(1)
    @DisplayName("CT-14: proprietário cadastra o imóvel com foto, escolhe o corretor e envia para aprovação")
    void proprietarioCadastraImovel() {
        etapaAnteriorOk = false;
        entrarComo(PROPRIETARIO, SENHA, "proprietario");
        driver.get(FRONT + "/proprietario/imoveis/novo");

        // Passo 1: dados básicos
        WebElement tipo = espera.until(ExpectedConditions.presenceOfElementLocated(By.id("im-tipo")));
        espera.until(d -> new Select(tipo).getOptions().size() > 1);
        new Select(tipo).selectByVisibleText("Casa");
        WebElement corretor = driver.findElement(By.id("im-corretor"));
        espera.until(d -> new Select(corretor).getOptions().size() > 1);
        Select listaCorretores = new Select(corretor);
        for (int i = 0; i < listaCorretores.getOptions().size(); i++) {
            if (listaCorretores.getOptions().get(i).getText().contains("Rafael Lima")) {
                listaCorretores.selectByIndex(i);
            }
        }
        digitar("im-titulo", TITULO);
        digitar("im-desc", "Imóvel criado pelo teste automatizado com Selenium.");
        marcar("venda", false);
        marcar("aluguel", true);
        digitar("im-va", "1800");
        clicarBotao("Continuar");

        // Passo 2: localização
        digitar("im-cep", "38740000");
        digitar("im-cidade", "Patrocínio");
        new Select(driver.findElement(By.id("im-uf"))).selectByValue("MG");
        digitar("im-bairro", "Centro");
        digitar("im-log", "Rua do Teste");
        digitar("im-num", "100");
        clicarBotao("Continuar");

        // Passo 3: detalhes
        digitar("im-at", "120");
        digitar("im-q", "2");
        digitar("im-b", "1");
        digitar("im-v", "1");
        clicarBotao("Continuar");

        // Passo 4: fotos (o input de arquivo fica escondido; o Selenium envia o caminho direto nele)
        espera.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("input[type=file]")))
                .sendKeys(FOTO.toString());
        espera.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("[aria-label='Fotos selecionadas'] li")));
        clicarBotao("Continuar");

        // Passo 5: revisão
        espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), "Rafael Lima"));
        clicarBotao("Salvar e enviar para aprovação");

        esperarAviso("Imóvel enviado para aprovação");
        espera.until(ExpectedConditions.urlMatches(".*/proprietario/imoveis$"));
        espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), TITULO));
        etapaAnteriorOk = true;
    }

    @Test
    @Order(2)
    @DisplayName("CT-05: corretor responsável aprova e o imóvel aparece na busca pública")
    void corretorAprova() {
        continuarSeEtapaAnteriorPassou();
        etapaAnteriorOk = false;
        entrarComo(CORRETOR, SENHA, "corretor");
        driver.get(FRONT + "/corretor/imoveis");
        clicar(By.xpath("//div[contains(@class,'abas')]//button[contains(., 'Aguardando aprovação')]"));

        clicarNaLinha(TITULO, "Aprovar e publicar");
        esperarAviso("Anúncio aprovado");

        driver.get(FRONT + "/imoveis");
        digitar("filtro-cidade", "patrocinio");
        clicarBotao("Aplicar filtros");
        clicar(By.cssSelector("a[aria-label='Ver detalhes: " + TITULO + "']"));
        espera.until(ExpectedConditions.textToBe(By.tagName("h1"), TITULO));
        espera.until(d -> fotosCarregadas() > 0);
        urlDoImovel = driver.getCurrentUrl();
        etapaAnteriorOk = true;
    }

    @Test
    @Order(3)
    @DisplayName("CT-11 (parte 1): cliente novo se cadastra, agenda visita e faz proposta")
    void clienteAgendaEPropoe() {
        continuarSeEtapaAnteriorPassou();
        etapaAnteriorOk = false;
        driver.get(FRONT + "/cadastro/cliente");
        digitar("cad-nome", CLIENTE_NOME);
        digitar("cad-cpf", cpfValido());
        digitar("cad-email", CLIENTE_EMAIL);
        digitar("cad-tel", "34991289645");
        digitar("cad-senha", CLIENTE_SENHA);
        digitar("cad-conf", CLIENTE_SENHA);
        marcarCaixa(driver.findElement(By.cssSelector("input[formcontrolname='aceiteTermos']")), true);
        clicarBotao("Criar conta");
        espera.until(ExpectedConditions.urlContains("/cliente/dashboard"));

        driver.get(urlDoImovel);
        espera.until(ExpectedConditions.textToBe(By.tagName("h1"), TITULO));

        // Visita
        clicarBotao("Agendar visita");
        preencherData("visita-data", proximoDiaUtil().toString());
        clicar(By.cssSelector("dialog[open] label.horario"));
        clicarNaJanela("Solicitar visita");
        esperarAviso("Visita solicitada");

        // Proposta
        clicarBotao("Fazer proposta");
        digitar("proposta-valor", "1700");
        digitar("proposta-pagamento", "Boleto mensal");
        clicarNaJanela("Enviar proposta");
        esperarAviso("Proposta enviada");
        etapaAnteriorOk = true;
    }

    @Test
    @Order(4)
    @DisplayName("CT-11 (parte 2): proprietário confirma a visita; corretor encaminha a proposta; proprietário aceita")
    void proprietarioConfirmaVisitaEAceitaProposta() {
        continuarSeEtapaAnteriorPassou();
        etapaAnteriorOk = false;

        // Quem aceita a visita é o proprietário; o corretor não tem mais o botão Confirmar.
        entrarComo(CORRETOR, SENHA, "corretor");
        driver.get(FRONT + "/corretor/agenda");
        espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), CLIENTE_NOME));
        assertThat(driver.findElements(By.xpath("//tr[contains(., \"" + CLIENTE_NOME
                + "\")]//button[normalize-space()='Confirmar']"))).isEmpty();
        sair();

        entrarComo(PROPRIETARIO, SENHA, "proprietario");
        driver.get(FRONT + "/proprietario/visitas");
        clicarNaLinha(CLIENTE_NOME, "Confirmar");
        esperarAviso("Visita confirmada");
        sair();

        entrarComo(CORRETOR, SENHA, "corretor");
        driver.get(FRONT + "/corretor/propostas");
        clicarNaLinha(TITULO, "Encaminhar ao proprietário");
        esperarAviso("Proposta encaminhada");
        sair();

        entrarComo(PROPRIETARIO, SENHA, "proprietario");
        driver.get(FRONT + "/proprietario/propostas");
        clicarNaLinha(TITULO, "Aceitar");
        clicarNaJanela("Aceitar");
        esperarAviso("Proposta aceita");
        etapaAnteriorOk = true;
    }

    @Test
    @Order(5)
    @DisplayName("CT-12: corretor avança a negociação para Documentação e conclui")
    void corretorConcluiNegociacao() {
        continuarSeEtapaAnteriorPassou();
        etapaAnteriorOk = false;
        entrarComo(CORRETOR, SENHA, "corretor");
        driver.get(FRONT + "/corretor/negociacoes");

        clicarNaLinha(TITULO, "Mudar etapa");
        new Select(espera.until(ExpectedConditions.elementToBeClickable(By.id("neg-etapa"))))
                .selectByValue("DOCUMENTACAO");
        digitar("neg-obs", "Documentos recebidos (teste Selenium)");
        clicarNaJanela("Salvar");
        esperarAviso("Etapa atualizada");

        clicarNaLinha(TITULO, "Concluir negociação");
        digitar("neg-valor", "1700");
        clicarNaJanela("Concluir");
        esperarAviso("Negociação concluída");

        // O imóvel alugado sai da busca pública.
        driver.get(FRONT + "/imoveis");
        digitar("filtro-cidade", "patrocinio");
        clicarBotao("Aplicar filtros");
        espera.until(ExpectedConditions.urlContains("cidade="));
        aguardarCarregar();
        assertThat(driver.findElements(By.cssSelector("a[aria-label='Ver detalhes: " + TITULO + "']"))).isEmpty();
        etapaAnteriorOk = true;
    }

    // ---------- apoio ----------

    private static void continuarSeEtapaAnteriorPassou() {
        assumeTrue(etapaAnteriorOk, "A etapa anterior do fluxo falhou.");
    }

    private void marcar(String controle, boolean marcado) {
        marcarCaixa(driver.findElement(By.cssSelector("input[formcontrolname='" + controle + "']")), marcado);
    }

    /** Segunda a sábado, dois dias à frente (a agenda exige 2 h de antecedência). */
    private static LocalDate proximoDiaUtil() {
        LocalDate dia = LocalDate.now().plusDays(2);
        return dia.getDayOfWeek() == DayOfWeek.SUNDAY ? dia.plusDays(1) : dia;
    }

    /** CPF válido aleatório (o cadastro não aceita CPF repetido). */
    private static String cpfValido() {
        int[] d = new int[11];
        for (int i = 0; i < 9; i++) {
            d[i] = ThreadLocalRandom.current().nextInt(10);
        }
        d[9] = digito(d, 9);
        d[10] = digito(d, 10);
        StringBuilder sb = new StringBuilder();
        for (int n : d) {
            sb.append(n);
        }
        return sb.toString();
    }

    private static int digito(int[] d, int tamanho) {
        int soma = 0;
        for (int i = 0; i < tamanho; i++) {
            soma += d[i] * (tamanho + 1 - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }
}
