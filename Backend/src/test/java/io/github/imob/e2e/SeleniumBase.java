package io.github.imob.e2e;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.openqa.selenium.By;
import org.openqa.selenium.ElementClickInterceptedException;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.net.HttpURLConnection;
import java.net.URI;
import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Base dos testes de interface com Selenium WebDriver (Chrome).
 * <p>
 * Os testes usam o sistema rodando de verdade: back-end em http://localhost:8080 (ImobApplication)
 * e front-end em http://localhost:4200 (npm start). Se um dos dois estiver fora do ar, os testes
 * são pulados. O Selenium Manager baixa o ChromeDriver sozinho na primeira execução.
 * Para rodar sem abrir a janela do Chrome, use a opção de VM {@code -Dheadless=true}.
 */
abstract class SeleniumBase {

    static final String FRONT = "http://localhost:4200";
    static final String API = "http://localhost:8080/api/v1";
    static final String SENHA = "Senha1234";
    static final String CORRETOR = "rafael.corretor@imob.local";
    static final String PROPRIETARIO = "julia.proprietario@imob.local";
    static final String ADMIN = "admin@imob.local";
    static final String SENHA_ADMIN = "Admin12345";

    WebDriver driver;
    WebDriverWait espera;

    @BeforeAll
    static void sistemaNoAr() {
        assumeTrue(responde(FRONT), "Front-end fora do ar: rode npm start em imob-frontend.");
        assumeTrue(responde(API + "/properties"), "Back-end fora do ar: rode a ImobApplication.");
    }

    @BeforeEach
    void abrirNavegador() {
        ChromeOptions opcoes = new ChromeOptions();
        opcoes.addArguments("--window-size=1366,900", "--lang=pt-BR");
        if (Boolean.getBoolean("headless")) {
            opcoes.addArguments("--headless=new");
        }
        driver = new ChromeDriver(opcoes);
        espera = new WebDriverWait(driver, Duration.ofSeconds(15));
    }

    @AfterEach
    void fecharNavegador() {
        if (driver != null) {
            driver.quit();
        }
    }

    // ---------- ações ----------

    void entrar(String email, String senha) {
        driver.get(FRONT + "/login");
        espera.until(ExpectedConditions.elementToBeClickable(By.id("login-email"))).sendKeys(email);
        driver.findElement(By.id("login-senha")).sendKeys(senha);
        clicar(By.cssSelector("form button[type=submit]"));
    }

    void entrarComo(String email, String senha, String area) {
        entrar(email, senha);
        espera.until(ExpectedConditions.urlContains("/" + area + "/dashboard"));
    }

    void sair() {
        clicar(By.cssSelector(".botao-perfil"));
        clicar(By.xpath("//*[@id='menu-perfil']//*[self::button or self::a][contains(., 'Sair')]"));
        espera.until(ExpectedConditions.not(ExpectedConditions.urlMatches(".*/(admin|corretor|proprietario|cliente)/.*")));
    }

    /** Navega pelo próprio app (sem recarregar a página), como um clique num link. */
    void irPara(String caminho) {
        js("history.pushState({}, '', arguments[0]); dispatchEvent(new PopStateEvent('popstate', {state: {}}));", caminho);
        espera.until(ExpectedConditions.urlContains(caminho));
        aguardarCarregar();
    }

    /** Rola o elemento para o meio da tela antes de clicar (botões no rodapé ficam atrás de outros elementos). */
    void clicar(By alvo) {
        WebElement elemento = espera.until(ExpectedConditions.elementToBeClickable(alvo));
        js("arguments[0].scrollIntoView({block: 'center'});", elemento);
        try {
            elemento.click();
        } catch (ElementClickInterceptedException e) {
            js("arguments[0].click();", elemento);
        }
    }

    void clicarBotao(String texto) {
        clicar(By.xpath("//button[normalize-space()='" + texto + "']"));
    }

    /** Botão dentro de uma janela (dialog) aberta. */
    void clicarNaJanela(String texto) {
        clicar(By.xpath("//dialog[@open]//button[normalize-space()='" + texto + "']"));
    }

    /** Botão dentro da linha/cartão que contém o texto informado. */
    void clicarNaLinha(String textoDaLinha, String botao) {
        String bloco = "*[self::tr or self::li or self::article]";
        String contem = "[contains(., \"" + textoDaLinha + "\")]";
        // a linha mais interna que contém o texto (não a tabela ou a lista inteira)
        clicar(By.xpath("//" + bloco + contem + "[not(.//" + bloco + contem + ")]//button[normalize-space()='"
                + botao + "']"));
    }

    /** Caixas de marcar podem estar escondidas pelo estilo; o clique vai pelo JavaScript. */
    void marcarCaixa(WebElement caixa, boolean marcado) {
        if (caixa.isSelected() != marcado) {
            js("arguments[0].click();", caixa);
        }
    }

    void digitar(String id, String texto) {
        WebElement campo = espera.until(ExpectedConditions.elementToBeClickable(By.id(id)));
        campo.clear();
        campo.sendKeys(texto);
    }

    /** Campos de data: o valor vai no formato do HTML (aaaa-mm-dd), igual em qualquer idioma. */
    void preencherData(String id, String valorIso) {
        WebElement campo = espera.until(ExpectedConditions.presenceOfElementLocated(By.id(id)));
        js("const c = arguments[0];"
                + "Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, arguments[1]);"
                + "c.dispatchEvent(new Event('input', {bubbles: true}));"
                + "c.dispatchEvent(new Event('change', {bubbles: true}));", campo, valorIso);
    }

    String esperarAviso(String trecho) {
        return espera.until(ExpectedConditions.visibilityOfElementLocated(
                By.xpath("//*[(@role='status' or @role='alert') and contains(., \"" + trecho + "\")]"))).getText();
    }

    void aguardarCarregar() {
        espera.until(d -> js("return document.querySelectorAll('app-skeleton, .skeleton').length === 0;"));
    }

    // ---------- verificações ----------

    long fotosQuebradas() {
        return ((Number) js("return [...document.images].filter(i => i.complete && i.getAttribute('src')"
                + " && i.naturalWidth === 0).length;")).longValue();
    }

    long fotosCarregadas() {
        return ((Number) js("return [...document.images].filter(i => i.complete && i.naturalWidth > 0).length;"))
                .longValue();
    }

    /** Começa a registrar as respostas de erro (4xx/5xx) das chamadas à API feitas pela página. */
    void registrarErrosDaApi() {
        js("window.__erros = []; if (!window.__fetchOriginal) { window.__fetchOriginal = window.fetch;"
                + " window.fetch = async function (r, o) { const resp = await window.__fetchOriginal.apply(this, arguments);"
                + " if (resp.status >= 400) { window.__erros.push(resp.status + ' ' + ((o && o.method) || 'GET') + ' '"
                + " + String(r && r.url || r).replace(/\\?.*/, '')); } return resp; }; }");
    }

    @SuppressWarnings("unchecked")
    List<String> errosDaApi() {
        return (List<String>) js("return window.__erros || [];");
    }

    Object js(String script, Object... args) {
        return ((JavascriptExecutor) driver).executeScript(script, args);
    }

    /** O servidor do Angular pode escutar só no IPv6 (::1); por isso tenta os dois endereços. */
    static boolean responde(String url) {
        for (String host : new String[] {"localhost", "127.0.0.1", "[::1]"}) {
            try {
                HttpURLConnection c = (HttpURLConnection) URI.create(url.replace("localhost", host)).toURL()
                        .openConnection();
                c.setConnectTimeout(2000);
                c.setReadTimeout(4000);
                if (c.getResponseCode() < 500) {
                    return true;
                }
            } catch (Exception e) {
                // tenta o próximo endereço
            }
        }
        return false;
    }
}
