package io.github.imob.favorito.dto;

import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;

import java.time.OffsetDateTime;

/** Favorito com o indicador {@code disponivel}: o imóvel pode ter saído de publicação (seção 4.4). */
public record FavoritoResponse(ImovelResumoResponse imovel, boolean disponivel, OffsetDateTime favoritadoEm) {
}
