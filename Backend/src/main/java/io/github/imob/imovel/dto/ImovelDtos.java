package io.github.imob.imovel.dto;

import io.github.imob.catalogo.dto.CatalogoDtos.ItemResponse;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.shared.validation.CEP;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class ImovelDtos {

    private ImovelDtos() {
    }

    /**
     * Criação e edição. {@code proprietarioId} é informado só por corretor e admin;
     * o proprietário cria sempre em nome próprio.
     */
    public record ImovelRequest(
            Long proprietarioId,
            @NotNull Long tipoId,
            @NotBlank @Size(min = 5, max = 120) String titulo,
            @Size(max = 5000) String descricao,
            boolean venda,
            boolean aluguel,
            @Positive BigDecimal precoVenda,
            @Positive BigDecimal valorAluguel,
            @PositiveOrZero BigDecimal condominio,
            @PositiveOrZero BigDecimal iptu,
            @NotBlank @CEP String cep,
            @NotNull Long bairroId,
            @NotBlank @Size(max = 200) String logradouro,
            @Size(max = 20) String numero,
            @Size(max = 100) String complemento,
            @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
            @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
            @PositiveOrZero BigDecimal areaTotal,
            @PositiveOrZero BigDecimal areaConstruida,
            @Min(0) @Max(50) int quartos,
            @Min(0) @Max(50) int suites,
            @Min(0) @Max(50) int banheiros,
            @Min(0) @Max(50) int vagas,
            List<Long> caracteristicas,
            /* Corretor que o proprietário escolheu para cuidar do imóvel. */
            Long corretorId) {

        @AssertTrue(message = "Informe ao menos uma finalidade: venda ou aluguel")
        public boolean isFinalidadeInformada() {
            return venda || aluguel;
        }

        @AssertTrue(message = "Preço de venda é obrigatório e maior que zero quando a finalidade inclui venda")
        public boolean isPrecoVendaCoerente() {
            return !venda || (precoVenda != null && precoVenda.signum() > 0);
        }

        @AssertTrue(message = "Valor de aluguel é obrigatório e maior que zero quando a finalidade inclui aluguel")
        public boolean isAluguelCoerente() {
            return !aluguel || (valorAluguel != null && valorAluguel.signum() > 0);
        }

        @AssertTrue(message = "Suítes não podem ser mais que quartos")
        public boolean isSuitesCoerentes() {
            return suites <= quartos;
        }
    }

    public record DisponibilidadeRequest(@NotNull Finalidade finalidade, @NotNull StatusDisponibilidade status,
                                         @Size(max = 300) String motivo) {
    }

    public record MotivoRequest(@NotBlank @Size(max = 500) String motivo) {
    }

    public record DefinirCorretorRequest(Long corretorId) {
    }

    public record TrocarProprietarioRequest(@NotNull Long proprietarioId) {
    }

    public record ImagemRequest(@Min(0) Integer ordem, Boolean capa) {
    }

    /**
     * Filtros da busca pública. Faixa de preço vale para a finalidade escolhida.
     * {@code cidade} e {@code bairro} são texto digitado: busca parcial, sem acento.
     */
    public record FiltroBusca(Finalidade finalidade, Long tipoId, Long cidadeId, Long bairroId,
                              BigDecimal precoMin, BigDecimal precoMax, Integer quartosMin, Integer banheirosMin,
                              Integer vagasMin, BigDecimal areaMin, BigDecimal areaMax, List<Long> caracteristicas,
                              String q, String cidade, String bairro) {
    }

    public record LocalizacaoResponse(String cep, String uf, Long cidadeId, String cidade, Long bairroId, String bairro,
                                      String logradouro, String numero, String complemento,
                                      BigDecimal latitude, BigDecimal longitude, boolean completa) {
    }

    public record ImagemResponse(Long id, String url, int ordem, boolean capa, String mime, long tamanho) {
    }

    /** Card de listagem e busca. */
    public record ImovelResumoResponse(Long id, String titulo, String tipo, boolean venda, boolean aluguel,
                                       BigDecimal precoVenda, BigDecimal valorAluguel, String cidade, String uf,
                                       String bairro, int quartos, int banheiros, int vagas, BigDecimal areaTotal,
                                       String capaUrl, StatusAprovacao statusAprovacao,
                                       StatusDisponibilidade dispVenda, StatusDisponibilidade dispAluguel,
                                       OffsetDateTime publicadoEm) {
    }

    /**
     * Detalhe. O endereço completo segue a matriz da seção 3; dados do proprietário e
     * campos de gestão só aparecem para quem gerencia o imóvel.
     */
    public record ImovelDetalheResponse(Long id, String titulo, String descricao, ItemResponse tipo,
                                        boolean venda, boolean aluguel, BigDecimal precoVenda, BigDecimal valorAluguel,
                                        BigDecimal condominio, BigDecimal iptu, LocalizacaoResponse localizacao,
                                        BigDecimal areaTotal, BigDecimal areaConstruida, int quartos, int suites,
                                        int banheiros, int vagas, List<ItemResponse> caracteristicas,
                                        List<ImagemResponse> imagens, StatusAprovacao statusAprovacao,
                                        StatusDisponibilidade dispVenda, StatusDisponibilidade dispAluguel,
                                        OffsetDateTime publicadoEm, Long corretorId, String corretorNome,
                                        Long proprietarioId, String proprietarioNome, String motivoRejeicao,
                                        Long visualizacoes, Long version) {
    }
}
