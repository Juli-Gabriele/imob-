package io.github.imob.proprietario.controller;

import io.github.imob.proprietario.dto.ProprietarioDtos.ProprietarioResponse;
import io.github.imob.proprietario.dto.ProprietarioDtos.VerificacaoRequest;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.security.UsuarioLogado;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Administração")
@RestController
@RequestMapping("/api/v1/admin/owners")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class ProprietarioController {

    private final ProprietarioService service;

    @PatchMapping("/{id}/verification")
    public ProprietarioResponse verificar(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                          @Valid @RequestBody VerificacaoRequest req) {
        return service.verificar(admin.id(), id, req.verificacao());
    }
}
