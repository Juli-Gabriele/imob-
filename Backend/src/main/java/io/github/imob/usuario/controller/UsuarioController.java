package io.github.imob.usuario.controller;

import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.usuario.dto.UsuarioDtos.AtivarPapelRequest;
import io.github.imob.usuario.dto.UsuarioDtos.ContaResponse;
import io.github.imob.usuario.dto.UsuarioDtos.EditarContaRequest;
import io.github.imob.usuario.dto.UsuarioDtos.TrocarEmailRequest;
import io.github.imob.usuario.dto.UsuarioDtos.TrocarSenhaRequest;
import io.github.imob.usuario.service.UsuarioService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Conta e perfis do usuário logado (seção 11.2). Sempre age sobre o próprio usuário. */
@Tag(name = "Conta e perfis")
@RestController
@RequestMapping("/api/v1/users/me")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService service;

    @GetMapping
    public ContaResponse me(@AuthenticationPrincipal UsuarioLogado usuario) {
        return service.me(usuario.id());
    }

    @PatchMapping
    public ContaResponse editar(@AuthenticationPrincipal UsuarioLogado usuario,
                                @Valid @RequestBody EditarContaRequest req) {
        return service.editar(usuario.id(), req);
    }

    @PatchMapping("/email")
    public ContaResponse trocarEmail(@AuthenticationPrincipal UsuarioLogado usuario,
                                     @Valid @RequestBody TrocarEmailRequest req) {
        return service.trocarEmail(usuario.id(), req);
    }

    @PatchMapping("/password")
    public ResponseEntity<Void> trocarSenha(@AuthenticationPrincipal UsuarioLogado usuario,
                                            @Valid @RequestBody TrocarSenhaRequest req) {
        service.trocarSenha(usuario.id(), req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/roles")
    @PreAuthorize("hasAnyRole('CLIENTE','PROPRIETARIO')")
    public ContaResponse ativarPapel(@AuthenticationPrincipal UsuarioLogado usuario,
                                     @Valid @RequestBody AtivarPapelRequest req) {
        return service.ativarPapel(usuario.id(), req);
    }

    @GetMapping("/export")
    public Map<String, Object> exportar(@AuthenticationPrincipal UsuarioLogado usuario) {
        return service.exportar(usuario.id());
    }

    @DeleteMapping
    @PreAuthorize("hasAnyRole('CLIENTE','PROPRIETARIO')")
    public ResponseEntity<Void> anonimizar(@AuthenticationPrincipal UsuarioLogado usuario) {
        service.anonimizar(usuario.id());
        return ResponseEntity.noContent().build();
    }
}
