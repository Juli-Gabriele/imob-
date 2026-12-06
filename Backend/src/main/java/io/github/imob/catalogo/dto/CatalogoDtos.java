package io.github.imob.catalogo.dto;

import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.catalogo.model.Cidade;
import io.github.imob.catalogo.model.TipoImovel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CatalogoDtos {

    private CatalogoDtos() {
    }

    public record ItemResponse(Long id, String nome, boolean ativo) {
        public static ItemResponse de(TipoImovel t) {
            return new ItemResponse(t.getId(), t.getNome(), t.isAtivo());
        }

        public static ItemResponse de(Caracteristica c) {
            return new ItemResponse(c.getId(), c.getNome(), c.isAtivo());
        }
    }

    public record CidadeResponse(Long id, Integer codigoIbge, String nome, String uf) {
        public static CidadeResponse de(Cidade c) {
            return new CidadeResponse(c.getId(), c.getCodigoIbge(), c.getNome(), c.getUf());
        }
    }

    public record BairroResponse(Long id, Long cidadeId, String nome) {
        public static BairroResponse de(Bairro b) {
            return new BairroResponse(b.getId(), b.getCidade().getId(), b.getNome());
        }
    }

    public record NomeRequest(@NotBlank @Size(max = 120) String nome) {
    }

    public record NovaCidadeRequest(
            @NotBlank @Size(max = 120) String nome,
            @NotBlank @Pattern(regexp = "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO",
                    message = "UF inválida") String uf) {
    }

    public record ItemRequest(@NotBlank @Size(max = 60) String nome, Boolean ativo) {
    }
}
