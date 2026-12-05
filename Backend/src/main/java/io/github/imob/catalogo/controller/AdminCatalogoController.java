package io.github.imob.catalogo.controller;

import io.github.imob.catalogo.dto.CatalogoDtos.ItemRequest;
import io.github.imob.catalogo.dto.CatalogoDtos.ItemResponse;
import io.github.imob.catalogo.service.CatalogoService;
import io.github.imob.catalogo.service.ParametroService;
import io.github.imob.shared.security.UsuarioLogado;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Tag(name = "Administração")
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminCatalogoController {

    private final CatalogoService catalogo;
    private final ParametroService parametros;

    @GetMapping("/property-types")
    public List<ItemResponse> tipos() {
        return catalogo.todosTipos();
    }

    @PostMapping("/property-types")
    public ResponseEntity<ItemResponse> criarTipo(@AuthenticationPrincipal UsuarioLogado admin,
                                                  @Valid @RequestBody ItemRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogo.criarTipo(admin.id(), req));
    }

    @PatchMapping("/property-types/{id}")
    public ItemResponse editarTipo(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                   @Valid @RequestBody ItemRequest req) {
        return catalogo.editarTipo(admin.id(), id, req);
    }

    @GetMapping("/features")
    public List<ItemResponse> caracteristicas() {
        return catalogo.todasCaracteristicas();
    }

    @PostMapping("/features")
    public ResponseEntity<ItemResponse> criarCaracteristica(@AuthenticationPrincipal UsuarioLogado admin,
                                                            @Valid @RequestBody ItemRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogo.criarCaracteristica(admin.id(), req));
    }

    @PatchMapping("/features/{id}")
    public ItemResponse editarCaracteristica(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                             @Valid @RequestBody ItemRequest req) {
        return catalogo.editarCaracteristica(admin.id(), id, req);
    }

    @GetMapping("/parameters")
    public Map<String, String> parametros() {
        return parametros.todos();
    }

    @PutMapping("/parameters")
    public Map<String, String> atualizarParametros(@AuthenticationPrincipal UsuarioLogado admin,
                                                   @RequestBody Map<String, String> valores) {
        return parametros.atualizar(admin.id(), valores);
    }
}
