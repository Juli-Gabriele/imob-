package io.github.imob.compatibilidade.service;

import io.github.imob.compatibilidade.model.Criterio;
import io.github.imob.compatibilidade.model.PreferenciaCliente;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.DadosImovel;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Preferencias;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Resultado;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Situacao;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/** Seção 6 e RN09/RN10. */
class CalculadoraCompatibilidadeTest {

    private static final long APARTAMENTO = 1L;
    private static final long SAO_PAULO = 10L;
    private static final long PINHEIROS = 100L;
    private static final long VILA_MADALENA = 101L;

    private final CalculadoraCompatibilidade calc = new CalculadoraCompatibilidade();

    private static Map<Criterio, Integer> pesosPadrao() {
        Map<Criterio, Integer> pesos = new EnumMap<>(Criterio.class);
        for (Criterio c : Criterio.values()) {
            pesos.put(c, c.pesoPadrao());
        }
        return pesos;
    }

    private static List<Criterio> com(Resultado r, Situacao situacao) {
        return r.criterios().stream().filter(c -> c.situacao() == situacao).map(c -> c.criterio()).toList();
    }

    /** Cliente procura apartamento para alugar em Pinheiros, R$ 2.000 a 3.000, 2 quartos (seção 6.4). */
    private static Preferencias exemplo(boolean rigido) {
        return new Preferencias(Set.of(APARTAMENTO), Set.of(SAO_PAULO), Set.of(PINHEIROS),
                new BigDecimal("2000"), new BigDecimal("3000"), rigido, 2, 2, null, null, null, null,
                null, null, Set.of());
    }

    private static DadosImovel imovel(long bairro, String preco, int quartos) {
        return new DadosImovel(APARTAMENTO, SAO_PAULO, bairro, new BigDecimal(preco), null, quartos, 1, 1,
                new BigDecimal("60"), Set.of());
    }

    @Test
    @DisplayName("Exemplo da seção 6.4: Vila Madalena, R$ 3.300, 2 quartos dá nota 70")
    void exemploDaDocumentacaoDa70() {
        Resultado r = calc.calcular(exemplo(false), imovel(VILA_MADALENA, "3300", 2), pesosPadrao());

        assertThat(r.eliminado()).isFalse();
        assertThat(r.nota()).isEqualTo(70);
        assertThat(com(r, Situacao.ATENDIDO)).containsExactlyInAnyOrder(Criterio.TIPO, Criterio.QUARTOS);
        assertThat(com(r, Situacao.PARCIAL)).containsExactlyInAnyOrder(Criterio.PRECO, Criterio.LOCALIZACAO);
    }

    @Test
    @DisplayName("Imóvel que atende tudo dá 100")
    void atendeTudo() {
        Resultado r = calc.calcular(exemplo(false), imovel(PINHEIROS, "2500", 2), pesosPadrao());
        assertThat(r.nota()).isEqualTo(100);
    }

    @Test
    @DisplayName("Preço acima do máximo rígido elimina o imóvel")
    void precoRigidoElimina() {
        Resultado r = calc.calcular(exemplo(true), imovel(PINHEIROS, "3300", 2), pesosPadrao());
        assertThat(r.eliminado()).isTrue();
        assertThat(r.nota()).isNull();
    }

    @Test
    @DisplayName("Preço abaixo do mínimo vale 0,8; 20% acima do máximo vale 0")
    void faixaDePreco() {
        Preferencias soPreco = new Preferencias(Set.of(), Set.of(), Set.of(), new BigDecimal("2000"),
                new BigDecimal("3000"), false, null, null, null, null, null, null, null, null, Set.of());
        assertThat(calc.calcular(soPreco, imovel(PINHEIROS, "1500", 2), pesosPadrao()).nota()).isEqualTo(80);
        assertThat(calc.calcular(soPreco, imovel(PINHEIROS, "3600", 2), pesosPadrao()).nota()).isZero();
    }

    @Test
    @DisplayName("Critérios não informados não contam: só cidades informadas dá 1 ou 0")
    void redistribuiPesos() {
        Preferencias soCidade = new Preferencias(Set.of(), Set.of(SAO_PAULO), Set.of(), null, null, false,
                null, null, null, null, null, null, null, null, Set.of());
        assertThat(calc.calcular(soCidade, imovel(VILA_MADALENA, "9999", 5), pesosPadrao()).nota()).isEqualTo(100);
        DadosImovel outraCidade = new DadosImovel(APARTAMENTO, 99L, 999L, new BigDecimal("1"), null, 1, 1, 1,
                null, Set.of());
        assertThat(calc.calcular(soCidade, outraCidade, pesosPadrao()).nota()).isZero();
    }

    @Test
    @DisplayName("Cliente que não aceita condomínio elimina imóvel com condomínio")
    void condominioElimina() {
        Preferencias p = new Preferencias(Set.of(), Set.of(), Set.of(), null, null, false, null, null, null, null,
                null, null, PreferenciaCliente.AceitaCondominio.NAO, null, Set.of());
        DadosImovel comCondominio = new DadosImovel(APARTAMENTO, SAO_PAULO, PINHEIROS, new BigDecimal("2000"),
                new BigDecimal("500"), 2, 1, 1, null, Set.of());
        assertThat(calc.calcular(p, comCondominio, pesosPadrao()).eliminado()).isTrue();
    }

    @Test
    @DisplayName("Condomínio acima do máximo multiplica a nota de preço por 0,7")
    void condominioAcimaDoMaximo() {
        Preferencias p = new Preferencias(Set.of(), Set.of(), Set.of(), new BigDecimal("2000"), new BigDecimal("3000"),
                false, null, null, null, null, null, null, null, new BigDecimal("400"), Set.of());
        DadosImovel i = new DadosImovel(APARTAMENTO, SAO_PAULO, PINHEIROS, new BigDecimal("2500"),
                new BigDecimal("600"), 2, 1, 1, null, Set.of());
        assertThat(calc.calcular(p, i, pesosPadrao()).nota()).isEqualTo(70);
    }

    @Test
    @DisplayName("Quartos, banheiros, vagas e área seguem as notas da seção 6.3")
    void notasPorCriterio() {
        assertThat(CalculadoraCompatibilidade.notaFaixaInteira(3, 2, 2)).isEqualTo(0.5);
        assertThat(CalculadoraCompatibilidade.notaFaixaInteira(5, 2, 2)).isZero();
        assertThat(CalculadoraCompatibilidade.notaMinimo(1, 2)).isEqualTo(0.5);
        assertThat(CalculadoraCompatibilidade.notaMinimo(2, 2)).isEqualTo(1.0);
        assertThat(CalculadoraCompatibilidade.notaArea(new BigDecimal("75"), new BigDecimal("100"), null)).isZero();
        assertThat(CalculadoraCompatibilidade.notaArea(new BigDecimal("90"), new BigDecimal("100"), null))
                .isEqualTo(0.6, org.assertj.core.data.Offset.offset(0.0001));
    }

    @Test
    @DisplayName("Características: proporção das desejadas que o imóvel tem")
    void caracteristicas() {
        Preferencias p = new Preferencias(Set.of(), Set.of(), Set.of(), null, null, false, null, null, null, null,
                null, null, null, null, Set.of(1L, 2L, 3L, 4L));
        DadosImovel i = new DadosImovel(APARTAMENTO, SAO_PAULO, PINHEIROS, BigDecimal.ONE, null, 1, 1, 1, null,
                Set.of(1L, 3L));
        assertThat(calc.calcular(p, i, pesosPadrao()).nota()).isEqualTo(50);
    }
}
