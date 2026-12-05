package io.github.imob.usuario.controller;

import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.dto.UsuarioDtos.CriarUsuarioAdminRequest;
import io.github.imob.usuario.dto.UsuarioDtos.DefinirPapeisRequest;
import io.github.imob.usuario.dto.UsuarioDtos.EditarUsuarioAdminRequest;
import io.github.imob.usuario.dto.UsuarioDtos.MudarStatusRequest;
import io.github.imob.usuario.dto.UsuarioDtos.UsuarioResumoResponse;
import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.service.AdminUsuarioService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@Tag(name = "Administração")
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUsuarioController {

    private final AdminUsuarioService service;

    @GetMapping("/users")
    public PageResponse<UsuarioResumoResponse> listar(@RequestParam(required = false) Papel papel,
                                                      @RequestParam(required = false) StatusConta status,
                                                      @RequestParam(required = false) String email,
                                                      Pageable pageable) {
        return service.listar(papel, status, email, pageable);
    }

    @PostMapping("/users")
    public ResponseEntity<ContaResponse> criar(@AuthenticationPrincipal UsuarioLogado admin,
                                               @Valid @RequestBody CriarUsuarioAdminRequest req) {
        ContaResponse criado = service.criar(admin.id(), req);
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @GetMapping("/users/{id}")
    public ContaResponse detalhe(@PathVariable Long id) {
        return service.detalhe(id);
    }

    @PatchMapping("/users/{id}")
    public ContaResponse editar(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                @Valid @RequestBody EditarUsuarioAdminRequest req) {
        return service.editar(admin.id(), id, req);
    }

    @PatchMapping("/users/{id}/status")
    public ContaResponse status(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                @Valid @RequestBody MudarStatusRequest req) {
        return service.mudarStatus(admin.id(), id, req);
    }

    @PutMapping("/users/{id}/roles")
    public ContaResponse papeis(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                @Valid @RequestBody DefinirPapeisRequest req) {
        return service.definirPapeis(admin.id(), id, req);
    }
}
