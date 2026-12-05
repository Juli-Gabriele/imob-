package io.github.imob.compatibilidade.controller;

import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PesoRequest;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PesoResponse;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PreferenciaRequest;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PreferenciaResponse;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.RecomendacaoResponse;
import io.github.imob.compatibilidade.service.CompatibilidadeService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Preferências e recomendações")
@RestController
@RequiredArgsConstructor
public class CompatibilidadeController {

    private final CompatibilidadeService service;

    @GetMapping("/api/v1/clients/me/preferences")
    @PreAuthorize("hasRole('CLIENTE')")
    public PreferenciaResponse minhas(@AuthenticationPrincipal UsuarioLogado cliente) {
        return service.preferencias(cliente.id());
    }

    @PutMapping("/api/v1/clients/me/preferences")
    @PreAuthorize("hasRole('CLIENTE')")
    public PreferenciaResponse salvarMinhas(@AuthenticationPrincipal UsuarioLogado cliente,
                                            @Valid @RequestBody PreferenciaRequest req) {
        return service.salvar(cliente.id(), req);
    }

    @GetMapping("/api/v1/clients/me/recommendations")
    @PreAuthorize("hasRole('CLIENTE')")
    public PageResponse<RecomendacaoResponse> recomendacoes(@AuthenticationPrincipal UsuarioLogado cliente,
                                                            Pageable pageable) {
        return service.recomendacoes(cliente.id(), pageable);
    }

    @GetMapping("/api/v1/clients/me/recommendations/{propertyId}")
    @PreAuthorize("hasRole('CLIENTE')")
    public RecomendacaoResponse recomendacao(@AuthenticationPrincipal UsuarioLogado cliente,
                                             @PathVariable Long propertyId) {
        return service.recomendacao(cliente.id(), propertyId);
    }

    @GetMapping("/api/v1/clients/{clientId}/preferences")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public PreferenciaResponse doCliente(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long clientId) {
        if (!usuario.admin()) {
            service.exigirVinculo(usuario.id(), clientId);
        }
        return service.preferencias(clientId);
    }

    @PutMapping("/api/v1/clients/{clientId}/preferences")
    @PreAuthorize("hasRole('CORRETOR')")
    public PreferenciaResponse salvarDoCliente(@AuthenticationPrincipal UsuarioLogado corretor,
                                               @PathVariable Long clientId, @Valid @RequestBody PreferenciaRequest req) {
        service.exigirVinculo(corretor.id(), clientId);
        return service.salvar(clientId, req);
    }

    @GetMapping("/api/v1/clients/{clientId}/recommendations")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public PageResponse<RecomendacaoResponse> recomendacoesDoCliente(@AuthenticationPrincipal UsuarioLogado usuario,
                                                                     @PathVariable Long clientId, Pageable pageable) {
        if (!usuario.admin()) {
            service.exigirVinculo(usuario.id(), clientId);
        }
        return service.recomendacoes(clientId, pageable);
    }

    @GetMapping("/api/v1/admin/compatibility-weights")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PesoResponse> pesos() {
        return service.listarPesos();
    }

    @PutMapping("/api/v1/admin/compatibility-weights")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PesoResponse> atualizarPesos(@AuthenticationPrincipal UsuarioLogado admin,
                                             @Valid @RequestBody List<@Valid PesoRequest> pesos) {
        return service.atualizarPesos(admin.id(), pesos);
    }
}
