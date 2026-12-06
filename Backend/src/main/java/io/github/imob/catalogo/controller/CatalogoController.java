package io.github.imob.catalogo.controller;

import io.github.imob.catalogo.dto.CatalogoDtos.BairroResponse;
import io.github.imob.catalogo.dto.CatalogoDtos.CidadeResponse;
import io.github.imob.catalogo.dto.CatalogoDtos.ItemResponse;
import io.github.imob.catalogo.dto.CatalogoDtos.NomeRequest;
import io.github.imob.catalogo.dto.CatalogoDtos.NovaCidadeRequest;
import io.github.imob.catalogo.service.CatalogoService;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Catálogo")
@RestController
@RequestMapping("/api/v1/catalog")
@RequiredArgsConstructor
public class CatalogoController {

    private final CatalogoService service;

    @GetMapping("/property-types")
    public List<ItemResponse> tipos() {
        return service.tiposAtivos();
    }

    @GetMapping("/features")
    public List<ItemResponse> caracteristicas() {
        return service.caracteristicasAtivas();
    }

    @GetMapping("/cities")
    public PageResponse<CidadeResponse> cidades(@RequestParam(required = false) String uf,
                                                @RequestParam(required = false) String q,
                                                @PageableDefault(size = 20, sort = "nome", direction = Sort.Direction.ASC)
                                                Pageable pageable) {
        return service.cidades(uf, q, pageable);
    }

    @PostMapping("/cities")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ResponseEntity<CidadeResponse> criarCidade(@Valid @RequestBody NovaCidadeRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarCidade(req.nome(), req.uf()));
    }

    @GetMapping("/cities/{id}/neighborhoods")
    public List<BairroResponse> bairros(@PathVariable Long id) {
        return service.bairros(id);
    }

    @PostMapping("/cities/{id}/neighborhoods")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CORRETOR','ADMIN')")
    public ResponseEntity<BairroResponse> criarBairro(@PathVariable Long id, @Valid @RequestBody NomeRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarBairro(id, req.nome()));
    }
}
