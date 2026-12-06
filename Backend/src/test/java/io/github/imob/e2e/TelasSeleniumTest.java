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

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Testes de sistema das telas (CT-10, CT-13 e CT-15 do plano de testes), com Selenium.
 * Só leem dados: não cadastram nem alteram nada no banco.
 */
@Tag("e2e")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@DisplayName("Selenium: telas do sistema")
class TelasSeleniumTest extends SeleniumBase {

    @Test
    @Order(1)
    @DisplayName("Página inicial mostra os imóveis em destaque, com foto")
    void paginaInicial() {
        driver.get(FRONT + "/");

        espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Imóveis em destaque"));
        espera.until(ExpectedConditions.numberOfElementsToBeMoreThan(By.cssSelector("article.card-imovel"), 0));
        espera.until(d -> fotosCarregadas() > 0);
        assertThat(fotosQuebradas()).as("fotos quebradas").isZero();
    }

    @Test
    @Order(2)
    @DisplayName("CT-13: busca pela cidade digitada, sem acento, com acento e só parte do nome")
    void buscaPorCidade() {
        for (String digitado : List.of("sao paulo", "SÃO PAULO", "paulo")) {
            driver.get(FRONT + "/imoveis");
            digitar("filtro-cidade", digitado);
            clicarBotao("Aplicar filtros");

            espera.until(ExpectedConditions.urlContains("cidade="));
            espera.until(ExpectedConditions.numberOfElementsToBeMoreThan(By.cssSelector("article.card-imovel"), 0));
            for (WebElement card : driver.findElements(By.cssSelector("article.card-imovel"))) {
                assertThat(card.getText()).as("busca por \"" + digitado + "\"").contains("São Paulo");
            }
        }
    }

    @Test
    @Order(3)
    @DisplayName("CT-13: bairro digitado filtra a busca")
    void buscaPorBairro() {
        driver.get(FRONT + "/imoveis");
        digitar("filtro-cidade", "sao paulo");
        digitar("filtro-bairro", "jardins");
        clicarBotao("Aplicar filtros");

        espera.until(ExpectedConditions.urlContains("bairro="));
        espera.until(ExpectedConditions.numberOfElementsToBeMoreThan(By.cssSelector("article.card-imovel"), 0));
        for (WebElement card : driver.findElements(By.cssSelector("article.card-imovel"))) {
            assertThat(card.getText()).contains("Jardins");
        }
    }

    @Test
    @Order(4)
    @DisplayName("Cidade que não existe mostra a mensagem de nenhum imóvel")
    void buscaSemResultado() {
        driver.get(FRONT + "/imoveis");
        digitar("filtro-cidade", "cidade que nao existe");
        clicarBotao("Aplicar filtros");

        espera.until(ExpectedConditions.urlContains("cidade="));
        espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), "0 imóveis encontrados"));
        assertThat(driver.findElements(By.cssSelector("article.card-imovel"))).isEmpty();
    }

    @Test
    @Order(5)
    @DisplayName("Detalhe do imóvel abre com o título e a galeria de fotos")
    void detalheDoImovel() {
        driver.get(FRONT + "/");
        WebElement verDetalhes = espera.until(ExpectedConditions.elementToBeClickable(
                By.cssSelector("article.card-imovel a[aria-label^='Ver detalhes']")));
        String titulo = verDetalhes.getAttribute("aria-label").replace("Ver detalhes: ", "");

        clicar(By.cssSelector("a[aria-label='Ver detalhes: " + titulo + "']"));

        espera.until(ExpectedConditions.urlMatches(".*/imoveis/\\d+$"));
        espera.until(ExpectedConditions.textToBe(By.tagName("h1"), titulo));
        espera.until(d -> fotosCarregadas() > 0);
        assertThat(fotosQuebradas()).isZero();
    }

    @Test
    @Order(6)
    @DisplayName("Login com senha errada mostra o erro e não entra")
    void loginInvalido() {
        entrar(CORRETOR, "senha-errada");

        assertThat(esperarAviso("E-mail ou senha inválidos")).isNotBlank();
        assertThat(driver.getCurrentUrl()).contains("/login");
    }

    @Test
    @Order(7)
    @DisplayName("Área restrita sem login leva para a tela de login")
    void rotaProtegida() {
        driver.get(FRONT + "/admin/dashboard");

        espera.until(ExpectedConditions.urlContains("/login"));
        assertThat(driver.findElement(By.tagName("h1")).getText()).isEqualTo("Entrar");
    }

    @Test
    @Order(8)
    @DisplayName("CT-10: todas as telas do administrador abrem sem erro")
    void telasDoAdmin() {
        verificarTodasAsTelas(ADMIN, SENHA_ADMIN, "admin");
    }

    @Test
    @Order(9)
    @DisplayName("CT-10: todas as telas do corretor abrem sem erro")
    void telasDoCorretor() {
        verificarTodasAsTelas(CORRETOR, SENHA, "corretor");
    }

    @Test
    @Order(10)
    @DisplayName("CT-10: todas as telas do proprietário abrem sem erro")
    void telasDoProprietario() {
        verificarTodasAsTelas(PROPRIETARIO, SENHA, "proprietario");
    }

    private void verificarTodasAsTelas(String email, String senha, String area) {
        entrarComo(email, senha, area);
        aguardarCarregar();
        registrarErrosDaApi();

        Set<String> menu = new LinkedHashSet<>();
        for (WebElement link : driver.findElements(By.cssSelector("aside a[href^='/" + area + "/']"))) {
            menu.add(link.getAttribute("pathname"));
        }
        menu.add("/" + area + "/perfil");
        assertThat(menu).hasSizeGreaterThan(3);

        List<String> problemas = new ArrayList<>();
        for (String tela : menu) {
            irPara(tela);
            if (fotosQuebradas() > 0) {
                problemas.add(tela + ": foto quebrada");
            }
            String pagina = driver.findElement(By.tagName("main")).getText();
            if (pagina.contains("Recurso não encontrado") || pagina.contains("Erro ao carregar")) {
                problemas.add(tela + ": mensagem de erro na tela");
            }
        }
        problemas.addAll(errosDaApi());

        assertThat(problemas).as("problemas nas telas do " + area).isEmpty();
    }

    @Test
    @Order(11)
    @DisplayName("CT-15: sair encerra a sessão (ao voltar na área restrita, pede login)")
    void sairEncerraSessao() {
        entrarComo(CORRETOR, SENHA, "corretor");

        sair();
        driver.navigate().refresh();
        driver.get(FRONT + "/corretor/dashboard");

        espera.until(ExpectedConditions.urlContains("/login"));
    }
}
