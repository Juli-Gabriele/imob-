package io.github.imob.imovel.controller;

import io.github.imob.imovel.dto.ImovelDtos.DefinirCorretorRequest;
import io.github.imob.imovel.dto.ImovelDtos.ImovelDetalheResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.dto.ImovelDtos.MotivoRequest;
import io.github.imob.imovel.dto.ImovelDtos.TrocarProprietarioRequest;
import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Administração")
@RestController
@RequestMapping("/api/v1/admin/properties")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminImovelController {

    private final ImovelService service;

    /** Fila de aprovação: {@code ?approval=PENDENTE}. */
    @GetMapping
    public PageResponse<ImovelResumoResponse> fila(@RequestParam(name = "approval", defaultValue = "PENDENTE")
                                                   StatusAprovacao status,
                                                   @PageableDefault(sort = "atualizadoEm", direction = Sort.Direction.ASC)
                                                   Pageable pageable) {
        return service.porAprovacao(status, pageable);
    }

    @PatchMapping("/{id}/approve")
    public ImovelDetalheResponse aprovar(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id) {
        return service.aprovar(admin.id(), id);
    }

    @PatchMapping("/{id}/reject")
    public ImovelDetalheResponse rejeitar(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                          @Valid @RequestBody MotivoRequest req) {
        return service.rejeitar(admin.id(), id, req.motivo());
    }

    @PatchMapping("/{id}/broker")
    public ImovelDetalheResponse corretor(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                          @RequestBody DefinirCorretorRequest req) {
        return service.definirCorretor(admin.id(), id, req.corretorId());
    }

    @PatchMapping("/{id}/owner")
    public ImovelDetalheResponse proprietario(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                              @Valid @RequestBody TrocarProprietarioRequest req) {
        return service.trocarProprietario(admin.id(), id, req.proprietarioId());
    }
}
