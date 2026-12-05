package io.github.imob.contrato.controller;

import io.github.imob.contrato.dto.ContratoDtos.AnaliseRequest;
import io.github.imob.contrato.dto.ContratoDtos.AssinarRequest;
import io.github.imob.contrato.dto.ContratoDtos.CancelarContratoRequest;
import io.github.imob.contrato.dto.ContratoDtos.DossieResponse;
import io.github.imob.contrato.dto.ContratoDtos.EmitirContratoRequest;
import io.github.imob.contrato.model.TipoAnalise;
import io.github.imob.contrato.service.ContratoService;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.shared.security.UsuarioLogado;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Contratos")
@RestController
@RequiredArgsConstructor
public class ContratoController {

    private final ContratoService service;

    @GetMapping("/api/v1/contracts")
    public PageResponse<DossieResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                               @RequestParam(required = false) StatusNegociacao status,
                                               @PageableDefault(sort = "inicio", direction = Sort.Direction.DESC, size = 50)
                                               Pageable pageable) {
        return service.listar(usuario, status, pageable);
    }

    @GetMapping("/api/v1/negotiations/{id}/contract")
    public DossieResponse dossie(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.dossie(usuario, id);
    }

    @PutMapping("/api/v1/negotiations/{id}/analyses/{tipo}")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public DossieResponse analisar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                   @PathVariable TipoAnalise tipo, @Valid @RequestBody AnaliseRequest req) {
        return service.analisar(usuario, id, tipo, req);
    }

    @PostMapping("/api/v1/negotiations/{id}/contract")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public ResponseEntity<DossieResponse> emitir(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                                 @Valid @RequestBody EmitirContratoRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.emitir(usuario, id, req));
    }

    @PatchMapping("/api/v1/negotiations/{id}/contract/sign")
    public DossieResponse assinar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                  @Valid @RequestBody AssinarRequest req) {
        return service.assinar(usuario, id, req.parte());
    }

    @PatchMapping("/api/v1/negotiations/{id}/contract/cancel")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public DossieResponse cancelar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                   @Valid @RequestBody CancelarContratoRequest req) {
        return service.cancelar(usuario, id, req.motivo());
    }
}
