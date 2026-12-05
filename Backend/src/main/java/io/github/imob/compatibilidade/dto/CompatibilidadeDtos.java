package io.github.imob.compatibilidade.dto;

import io.github.imob.compatibilidade.model.Criterio;
import io.github.imob.compatibilidade.model.PreferenciaCliente;
import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.model.Finalidade;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.util.List;

public final class CompatibilidadeDtos {

    private CompatibilidadeDtos() {
    }

    public record PreferenciaRequest(
            @NotNull PreferenciaCliente.FinalidadeDesejada finalidade,
            List<Long> tipos,
            List<Long> cidades,
            List<Long> bairros,
            @PositiveOrZero BigDecimal precoCompraMin,
            @PositiveOrZero BigDecimal precoCompraMax,
            @PositiveOrZero BigDecimal precoAluguelMin,
            @PositiveOrZero BigDecimal precoAluguelMax,
            boolean precoMaxRigido,
            @Min(0) @Max(50) Integer quartosMin,
            @Min(0) @Max(50) Integer quartosMax,
            @Min(0) @Max(50) Integer banheirosMin,
            @Min(0) @Max(50) Integer vagasMin,
            @PositiveOrZero BigDecimal areaMin,
            @PositiveOrZero BigDecimal areaMax,
            PreferenciaCliente.AceitaCondominio aceitaCondominio,
            @PositiveOrZero BigDecimal condominioMax,
            List<Long> caracteristicas) {

        @AssertTrue(message = "Mínimos não podem ser maiores que os máximos")
        public boolean isFaixasCoerentes() {
            return menorOuIgual(precoCompraMin, precoCompraMax) && menorOuIgual(precoAluguelMin, precoAluguelMax)
                    && menorOuIgual(areaMin, areaMax)
                    && (quartosMin == null || quartosMax == null || quartosMin <= quartosMax);
        }

        private static boolean menorOuIgual(BigDecimal a, BigDecimal b) {
            return a == null || b == null || a.compareTo(b) <= 0;
        }
    }

    public record IdNome(Long id, String nome) {
    }

    public record PreferenciaResponse(Long clienteId, PreferenciaCliente.FinalidadeDesejada finalidade,
                                      List<IdNome> tipos, List<IdNome> cidades, List<IdNome> bairros,
                                      BigDecimal precoCompraMin, BigDecimal precoCompraMax,
                                      BigDecimal precoAluguelMin, BigDecimal precoAluguelMax, boolean precoMaxRigido,
                                      Integer quartosMin, Integer quartosMax, Integer banheirosMin, Integer vagasMin,
                                      BigDecimal areaMin, BigDecimal areaMax,
                                      PreferenciaCliente.AceitaCondominio aceitaCondominio, BigDecimal condominioMax,
                                      List<IdNome> caracteristicas) {
    }

    public record CriterioAvaliado(Criterio criterio, double nota) {
    }

    /** Recomendação com a nota e a justificativa (critérios atendidos, parciais e não atendidos). */
    public record RecomendacaoResponse(ImovelResumoResponse imovel, int nota, Finalidade finalidadeAvaliada,
                                       List<CriterioAvaliado> atendidos, List<CriterioAvaliado> parcialmenteAtendidos,
                                       List<CriterioAvaliado> naoAtendidos, String aviso) {
    }

    public record PesoRequest(@NotNull Criterio criterio, @Min(0) @Max(100) int peso) {
    }

    public record PesoResponse(Criterio criterio, int peso, int pesoPadrao) {
    }
}
