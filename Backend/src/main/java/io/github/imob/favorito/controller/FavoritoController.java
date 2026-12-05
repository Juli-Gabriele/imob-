package io.github.imob.favorito.controller;

import io.github.imob.favorito.dto.FavoritoResponse;
import io.github.imob.favorito.service.FavoritoService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Favoritos")
@RestController
@RequestMapping("/api/v1/clients/me/favorites")
@PreAuthorize("hasRole('CLIENTE')")
@RequiredArgsConstructor
public class FavoritoController {

    private final FavoritoService service;

    @GetMapping
    public PageResponse<FavoritoResponse> listar(@AuthenticationPrincipal UsuarioLogado cliente,
                                                 @PageableDefault(sort = "criadoEm", direction = Sort.Direction.DESC)
                                                 Pageable pageable) {
        return service.listar(cliente.id(), pageable);
    }

    @PutMapping("/{propertyId}")
    public ResponseEntity<Void> favoritar(@AuthenticationPrincipal UsuarioLogado cliente, @PathVariable Long propertyId) {
        service.favoritar(cliente.id(), propertyId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{propertyId}")
    public ResponseEntity<Void> desfavoritar(@AuthenticationPrincipal UsuarioLogado cliente,
                                             @PathVariable Long propertyId) {
        service.desfavoritar(cliente.id(), propertyId);
        return ResponseEntity.noContent().build();
    }
}
