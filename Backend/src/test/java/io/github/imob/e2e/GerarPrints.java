package io.github.imob.e2e;

import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Gera as imagens (PNG) das telas principais do sistema, para a documentação.
 * <p>
 * Não é um teste: o nome não termina em Test, então o {@code mvn test} normal não o executa.
 * Para gerar as imagens, com a API e o front-end no ar: {@code mvnw test -Dtest=GerarPrints}.
 * As imagens ficam na pasta {@code imagens-telas}, ao lado da pasta Backend.
 */
class GerarPrints extends SeleniumBase {

    static {
        System.setProperty("headless", "true");
    }

    private static final String CLIENTE = "ana.cliente@imob.local";
    private final Path pasta = Path.of("..", "imagens-telas").toAbsolutePath().normalize();
    private final List<String> falhas = new ArrayList<>();

    @Test
    void gerar() throws Exception {
        Files.createDirectories(pasta);

        // ---- área pública ----
        driver.get(FRONT + "/");
        espera.until(ExpectedConditions.numberOfElementsToBeMoreThan(By.cssSelector("article.card-imovel"), 0));
        foto("01-pagina-inicial");
        driver.get(FRONT + "/imoveis");
        espera.until(ExpectedConditions.numberOfElementsToBeMoreThan(By.cssSelector("article.card-imovel"), 0));
        foto("02-busca-de-imoveis");
        tentar("03-detalhe-do-imovel", () -> {
            WebElement link = espera.until(ExpectedConditions.presenceOfElementLocated(
                    By.cssSelector("article.card-imovel a[href*='/imoveis/']")));
            driver.get(link.getAttribute("href"));
            espera.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Agendar visita"));
        });
        tentar("04-contato", () -> driver.get(FRONT + "/contato"));
        tentar("05-cadastro", () -> driver.get(FRONT + "/cadastro"));
        tentar("06-login", () -> driver.get(FRONT + "/login"));

        // ---- cliente ----
        entrarComo(CLIENTE, SENHA, "cliente");
        foto("07-cliente-painel");
        tela("08-cliente-preferencias", "/cliente/preferencias");
        tela("09-cliente-imoveis-compativeis", "/cliente/compativeis");
        tela("10-cliente-favoritos", "/cliente/favoritos");
        tela("11-cliente-visitas", "/cliente/visitas");
        tela("12-cliente-propostas", "/cliente/propostas");
        tela("13-cliente-mensagens-corretores", "/cliente/mensagens");
        sairSemFalhar();

        // ---- proprietário ----
        entrarComo(PROPRIETARIO, SENHA, "proprietario");
        foto("14-proprietario-painel");
        tela("15-proprietario-meus-imoveis", "/proprietario/imoveis");
        tela("16-proprietario-cadastrar-imovel", "/proprietario/imoveis/novo");
        tela("17-proprietario-visitas", "/proprietario/visitas");
        tela("18-proprietario-propostas", "/proprietario/propostas");
        tela("19-proprietario-negociacoes", "/proprietario/negociacoes");
        sairSemFalhar();

        // ---- corretor ----
        entrarComo(CORRETOR, SENHA, "corretor");
        foto("20-corretor-painel");
        tela("21-corretor-imoveis", "/corretor/imoveis");
        tentar("22-corretor-aguardando-aprovacao", () -> clicar(By.xpath(
                "//*[self::button or self::a][contains(normalize-space(), 'Aguardando aprova')]")));
        tela("23-corretor-agenda-de-visitas", "/corretor/agenda");
        tela("24-corretor-propostas", "/corretor/propostas");
        tela("25-corretor-negociacoes", "/corretor/negociacoes");
        tela("26-corretor-clientes", "/corretor/clientes");
        sairSemFalhar();

        // ---- administrador ----
        entrarComo(ADMIN, SENHA_ADMIN, "admin");
        foto("27-admin-painel");
        tela("28-admin-usuarios", "/admin/usuarios");
        tela("29-admin-tipos-e-caracteristicas", "/admin/tipos-imoveis");
        tela("30-admin-relatorios", "/admin/relatorios");
        tela("31-admin-auditoria", "/admin/auditoria");

        Files.writeString(pasta.resolve("_falhas.txt"), String.join(System.lineSeparator(), falhas));
    }

    private void tela(String nome, String caminho) {
        tentar(nome, () -> irPara(caminho));
    }

    private void tentar(String nome, Runnable abrir) {
        try {
            abrir.run();
            foto(nome);
        } catch (Exception e) {
            falhas.add(nome + ": " + e.getClass().getSimpleName() + " " + String.valueOf(e.getMessage()).lines()
                    .findFirst().orElse(""));
        }
    }

    private void sairSemFalhar() {
        try {
            sair();
        } catch (Exception e) {
            driver.manage().deleteAllCookies();
            js("localStorage.clear(); sessionStorage.clear();");
            driver.get(FRONT + "/");
        }
    }

    private void foto(String nome) throws Exception {
        aguardarCarregar();
        Thread.sleep(1500); // fotos e gráficos terminam de carregar
        js("document.querySelectorAll('[role=status], [role=alert]').forEach(e => e.remove()); window.scrollTo(0, 0);");
        byte[] png = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES);
        Files.write(pasta.resolve(nome + ".png"), png);
    }
}
