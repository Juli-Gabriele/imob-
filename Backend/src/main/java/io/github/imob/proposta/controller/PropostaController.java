package io.github.imob.proposta.controller;

import io.github.imob.proposta.dto.PropostaDtos.ContrapropostaRequest;
import io.github.imob.proposta.dto.PropostaDtos.DecisaoRequest;
import io.github.imob.proposta.dto.PropostaDtos.PropostaDetalheResponse;
import io.github.imob.proposta.dto.PropostaDtos.PropostaRequest;
import io.github.imob.proposta.dto.PropostaDtos.PropostaResponse;
import io.github.imob.proposta.model.StatusProposta;
import io.github.imob.proposta.service.PropostaService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Propostas")
@RestController
@RequestMapping("/api/v1/proposals")
@RequiredArgsConstructor
public class PropostaController {

    private final PropostaService service;

    @PostMapping
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<PropostaResponse> enviar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                   @Valid @RequestBody PropostaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.enviar(usuario, req));
    }

    @GetMapping
    public PageResponse<PropostaResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                 @RequestParam(required = false) Long propertyId,
                                                 @RequestParam(required = false) StatusProposta status,
                                                 @PageableDefault(sort = "criadoEm", direction = Sort.Direction.DESC)
                                                 Pageable pageable) {
        return service.listar(usuario, propertyId, status, pageable);
    }

    @GetMapping("/{id}")
    public PropostaDetalheResponse detalhe(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.detalhe(usuario, id);
    }

    @PatchMapping("/{id}/forward")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public PropostaResponse encaminhar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.encaminhar(usuario, id);
    }

    @PatchMapping("/{id}/accept")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CLIENTE')")
    public PropostaResponse aceitar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                    @Valid @RequestBody(required = false) DecisaoRequest req) {
        return service.aceitar(usuario, id, req == null ? null : req.justificativa());
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CLIENTE')")
    public PropostaResponse rejeitar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                     @Valid @RequestBody(required = false) DecisaoRequest req) {
        return service.rejeitar(usuario, id, req == null ? null : req.justificativa());
    }

    @PostMapping("/{id}/counter")
    @PreAuthorize("hasAnyRole('PROPRIETARIO','CLIENTE')")
    public ResponseEntity<PropostaResponse> contrapropor(@AuthenticationPrincipal UsuarioLogado usuario,
                                                         @PathVariable Long id,
                                                         @Valid @RequestBody ContrapropostaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.contrapropor(usuario, id, req));
    }

    @PatchMapping("/{id}/withdraw")
    @PreAuthorize("hasRole('CLIENTE')")
    public PropostaResponse retirar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.retirar(usuario, id);
    }
}
