package io.github.imob.compatibilidade.service;

import io.github.imob.compatibilidade.model.Criterio;
import io.github.imob.compatibilidade.model.PreferenciaCliente;

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Cálculo puro da compatibilidade (seção 6), sem acesso a banco, para ser testado
 * isoladamente. Critérios não informados não contam; seu peso é redistribuído (RN10).
 *
 * <pre>nota = 100 · Σ(w·s) / Σ(w), sobre os critérios informados</pre>
 */
public final class CalculadoraCompatibilidade {

    private static final BigDecimal VINTE_POR_CENTO = new BigDecimal("0.20");
    private static final BigDecimal VINTE_CINCO_POR_CENTO = new BigDecimal("0.25");
    private static final double FATOR_CONDOMINIO = 0.7;

    public enum Situacao { ATENDIDO, PARCIAL, NAO_ATENDIDO }

    /** Preferências já resolvidas para uma finalidade (compra ou aluguel). */
    public record Preferencias(Set<Long> tipos, Set<Long> cidades, Set<Long> bairros,
                               BigDecimal precoMin, BigDecimal precoMax, boolean precoMaxRigido,
                               Integer quartosMin, Integer quartosMax, Integer banheirosMin, Integer vagasMin,
                               BigDecimal areaMin, BigDecimal areaMax, PreferenciaCliente.AceitaCondominio aceitaCondominio,
                               BigDecimal condominioMax, Set<Long> caracteristicas) {
    }

    /** Dados do imóvel relevantes para o cálculo, na finalidade avaliada. */
    public record DadosImovel(Long tipoId, Long cidadeId, Long bairroId, BigDecimal preco, BigDecimal condominio,
                              int quartos, int banheiros, int vagas, BigDecimal areaTotal, Set<Long> caracteristicas) {
    }

    public record AvaliacaoCriterio(Criterio criterio, double nota, Situacao situacao) {
    }

    /** {@code nota} é nula quando o imóvel foi eliminado. */
    public record Resultado(Integer nota, boolean eliminado, String motivoEliminacao, List<AvaliacaoCriterio> criterios) {
    }

    public Resultado calcular(Preferencias p, DadosImovel i, Map<Criterio, Integer> pesos) {
        String eliminacao = eliminacao(p, i);
        if (eliminacao != null) {
            return new Resultado(null, true, eliminacao, List.of());
        }
        Map<Criterio, Double> notas = new EnumMap<>(Criterio.class);
        notaPreco(p, i).ifPresent(n -> notas.put(Criterio.PRECO, n));
        notaLocalizacao(p, i).ifPresent(n -> notas.put(Criterio.LOCALIZACAO, n));
        if (!vazio(p.tipos())) {
            notas.put(Criterio.TIPO, p.tipos().contains(i.tipoId()) ? 1.0 : 0.0);
        }
        if (p.quartosMin() != null || p.quartosMax() != null) {
            notas.put(Criterio.QUARTOS, notaFaixaInteira(i.quartos(), p.quartosMin(), p.quartosMax()));
        }
        if (!vazio(p.caracteristicas())) {
            long tem = p.caracteristicas().stream().filter(c -> i.caracteristicas() != null && i.caracteristicas().contains(c)).count();
            notas.put(Criterio.CARACTERISTICAS, (double) tem / p.caracteristicas().size());
        }
        if (p.banheirosMin() != null) {
            notas.put(Criterio.BANHEIROS, notaMinimo(i.banheiros(), p.banheirosMin()));
        }
        if (p.vagasMin() != null) {
            notas.put(Criterio.VAGAS, notaMinimo(i.vagas(), p.vagasMin()));
        }
        if (p.areaMin() != null || p.areaMax() != null) {
            notas.put(Criterio.AREA, notaArea(i.areaTotal(), p.areaMin(), p.areaMax()));
        }

        double somaPesos = 0;
        double somaPonderada = 0;
        List<AvaliacaoCriterio> avaliacoes = new ArrayList<>();
        for (var e : notas.entrySet()) {
            int w = pesos.getOrDefault(e.getKey(), e.getKey().pesoPadrao());
            somaPesos += w;
            somaPonderada += w * e.getValue();
            avaliacoes.add(new AvaliacaoCriterio(e.getKey(), arredondar(e.getValue()), situacao(e.getValue())));
        }
        int nota = somaPesos == 0 ? 100 : (int) Math.round(100.0 * somaPonderada / somaPesos);
        return new Resultado(nota, false, null, avaliacoes);
    }

    /** Elimina: preço acima do máximo rígido e condomínio quando o cliente não aceita. */
    private static String eliminacao(Preferencias p, DadosImovel i) {
        if (p.precoMaxRigido() && p.precoMax() != null && i.preco() != null && i.preco().compareTo(p.precoMax()) > 0) {
            return "Preço acima do máximo";
        }
        if (p.aceitaCondominio() == PreferenciaCliente.AceitaCondominio.NAO
                && i.condominio() != null && i.condominio().signum() > 0) {
            return "Imóvel com condomínio";
        }
        return null;
    }

    /**
     * 1 dentro da faixa; abaixo do mínimo = 0,8; acima do máximo cai linearmente até 0 em +20%.
     * Se o condomínio passa do máximo, a nota de preço é multiplicada por 0,7.
     */
    private static java.util.Optional<Double> notaPreco(Preferencias p, DadosImovel i) {
        boolean faixa = p.precoMin() != null || p.precoMax() != null;
        if (!faixa && p.condominioMax() == null) {
            return java.util.Optional.empty();
        }
        double nota = 1.0;
        if (faixa && i.preco() != null) {
            if (p.precoMin() != null && i.preco().compareTo(p.precoMin()) < 0) {
                nota = 0.8;
            } else if (p.precoMax() != null && i.preco().compareTo(p.precoMax()) > 0) {
                BigDecimal excesso = i.preco().subtract(p.precoMax());
                BigDecimal limite = p.precoMax().multiply(VINTE_POR_CENTO);
                nota = Math.max(0, 1 - excesso.divide(limite, MathContext.DECIMAL64).doubleValue());
            }
        } else if (faixa) {
            nota = 0;
        }
        if (p.condominioMax() != null && i.condominio() != null && i.condominio().compareTo(p.condominioMax()) > 0) {
            nota *= FATOR_CONDOMINIO;
        }
        return java.util.Optional.of(nota);
    }

    /** 1 se o bairro está na lista; 0,6 se só a cidade está; 0 caso contrário. Só cidades: 1 ou 0. */
    private static java.util.Optional<Double> notaLocalizacao(Preferencias p, DadosImovel i) {
        boolean temBairros = !vazio(p.bairros());
        boolean temCidades = !vazio(p.cidades());
        if (!temBairros && !temCidades) {
            return java.util.Optional.empty();
        }
        if (temBairros && p.bairros().contains(i.bairroId())) {
            return java.util.Optional.of(1.0);
        }
        if (temCidades && p.cidades().contains(i.cidadeId())) {
            return java.util.Optional.of(temBairros ? 0.6 : 1.0);
        }
        return java.util.Optional.of(0.0);
    }

    /** 1 dentro da faixa; 0,5 se a 1 da faixa; 0 além disso. */
    static double notaFaixaInteira(int valor, Integer min, Integer max) {
        int distancia = 0;
        if (min != null && valor < min) {
            distancia = min - valor;
        } else if (max != null && valor > max) {
            distancia = valor - max;
        }
        return distancia == 0 ? 1.0 : distancia == 1 ? 0.5 : 0.0;
    }

    /** 1 se atinge o mínimo; 0,5 se falta 1; 0 além disso. */
    static double notaMinimo(int valor, int minimo) {
        return valor >= minimo ? 1.0 : valor == minimo - 1 ? 0.5 : 0.0;
    }

    /** 1 dentro da faixa; cai linearmente até 0 a 25% fora dela. */
    static double notaArea(BigDecimal area, BigDecimal min, BigDecimal max) {
        if (area == null) {
            return 0;
        }
        if (min != null && area.compareTo(min) < 0) {
            BigDecimal falta = min.subtract(area);
            return Math.max(0, 1 - falta.divide(min.multiply(VINTE_CINCO_POR_CENTO), MathContext.DECIMAL64).doubleValue());
        }
        if (max != null && area.compareTo(max) > 0) {
            BigDecimal excesso = area.subtract(max);
            return Math.max(0, 1 - excesso.divide(max.multiply(VINTE_CINCO_POR_CENTO), MathContext.DECIMAL64).doubleValue());
        }
        return 1.0;
    }

    private static Situacao situacao(double nota) {
        if (nota >= 0.9999) {
            return Situacao.ATENDIDO;
        }
        return nota > 0 ? Situacao.PARCIAL : Situacao.NAO_ATENDIDO;
    }

    private static double arredondar(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static boolean vazio(Set<?> s) {
        return s == null || s.isEmpty();
    }
}
