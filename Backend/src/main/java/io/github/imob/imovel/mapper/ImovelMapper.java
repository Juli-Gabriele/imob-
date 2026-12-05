package io.github.imob.imovel.mapper;

import io.github.imob.catalogo.dto.CatalogoDtos.ItemResponse;
import io.github.imob.catalogo.model.Cidade;
import io.github.imob.imovel.dto.ImovelDtos.ImagemResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelDetalheResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.dto.ImovelDtos.LocalizacaoResponse;
import io.github.imob.imovel.model.ImagemImovel;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.shared.config.Fusos;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;

/** Entidade ↔ DTO de imóveis. Aplica a visibilidade do endereço (seção 4.2). */
@Component
public class ImovelMapper {

    public ImovelResumoResponse resumo(Imovel i) {
        Cidade c = i.getBairro().getCidade();
        return new ImovelResumoResponse(i.getId(), i.getTitulo(), i.getTipo().getNome(), i.isVenda(), i.isAluguel(),
                i.isVenda() ? i.getPrecoVenda() : null, i.isAluguel() ? i.getValorAluguel() : null,
                c.getNome(), c.getUf(), i.getBairro().getNome(), i.getQuartos(), i.getBanheiros(), i.getVagas(),
                i.getAreaTotal(), i.capa().map(img -> url(i, img)).orElse(null), i.getStatusAprovacao(),
                i.getDispVenda(), i.getDispAluguel(), Fusos.local(i.getPublicadoEm()));
    }

    /**
     * @param enderecoCompleto se logradouro, número e coordenadas exatas podem aparecer
     * @param gestao           se quem pede gerencia o imóvel (proprietário, corretor responsável, admin)
     */
    public ImovelDetalheResponse detalhe(Imovel i, boolean enderecoCompleto, boolean gestao) {
        Cidade c = i.getBairro().getCidade();
        LocalizacaoResponse local = new LocalizacaoResponse(
                enderecoCompleto ? i.getCep() : i.getCep().substring(0, 5) + "-000",
                c.getUf(), c.getId(), c.getNome(), i.getBairro().getId(), i.getBairro().getNome(),
                enderecoCompleto ? i.getLogradouro() : null,
                enderecoCompleto ? i.getNumero() : null,
                enderecoCompleto ? i.getComplemento() : null,
                coordenada(i.getLatitude(), enderecoCompleto),
                coordenada(i.getLongitude(), enderecoCompleto),
                enderecoCompleto);
        return new ImovelDetalheResponse(i.getId(), i.getTitulo(), i.getDescricao(),
                new ItemResponse(i.getTipo().getId(), i.getTipo().getNome(), i.getTipo().isAtivo()),
                i.isVenda(), i.isAluguel(), i.getPrecoVenda(), i.getValorAluguel(), i.getCondominio(), i.getIptu(),
                local, i.getAreaTotal(), i.getAreaConstruida(), i.getQuartos(), i.getSuites(), i.getBanheiros(),
                i.getVagas(),
                i.getCaracteristicas().stream()
                        .sorted(Comparator.comparing(x -> x.getNome()))
                        .map(x -> new ItemResponse(x.getId(), x.getNome(), x.isAtivo())).toList(),
                i.getImagens().stream().map(img -> imagem(i, img)).toList(),
                i.getStatusAprovacao(), i.getDispVenda(), i.getDispAluguel(), Fusos.local(i.getPublicadoEm()),
                i.corretorId(), i.getCorretor() == null ? null : i.getCorretor().getNome(),
                gestao ? i.proprietarioId() : null,
                gestao ? i.getProprietario().getNomeRazao() : null,
                gestao ? i.getMotivoRejeicao() : null,
                gestao ? i.getVisualizacoes() : null,
                gestao ? i.getVersion() : null);
    }

    public ImagemResponse imagem(Imovel i, ImagemImovel img) {
        return new ImagemResponse(img.getId(), url(i, img), img.getOrdem(), img.isCapa(), img.getMime(), img.getTamanho());
    }

    private static String url(Imovel i, ImagemImovel img) {
        return "/api/v1/properties/" + i.getId() + "/images/" + img.getId() + "/file";
    }

    /** Localização aproximada no público: coordenadas com 2 casas (~1 km). */
    private static BigDecimal coordenada(BigDecimal valor, boolean exata) {
        if (valor == null) {
            return null;
        }
        return exata ? valor : valor.setScale(2, RoundingMode.HALF_UP);
    }
}
