package io.github.imob.atendimento.controller;

import io.github.imob.atendimento.dto.AtendimentoDtos.AtendimentoResponse;
import io.github.imob.atendimento.dto.AtendimentoDtos.AtualizarAtendimentoRequest;
import io.github.imob.atendimento.dto.AtendimentoDtos.ClienteAtendidoRequest;
import io.github.imob.atendimento.dto.AtendimentoDtos.ClienteAtendidoResponse;
import io.github.imob.atendimento.dto.AtendimentoDtos.LeadRequest;
import io.github.imob.atendimento.dto.AtendimentoDtos.TransferirRequest;
import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.service.AtendimentoService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Atendimentos")
@RestController
@RequiredArgsConstructor
public class AtendimentoController {

    private final AtendimentoService service;

    @GetMapping("/api/v1/brokers/me/clients")
    @PreAuthorize("hasRole('CORRETOR')")
    public PageResponse<ClienteAtendidoResponse> clientes(@AuthenticationPrincipal UsuarioLogado corretor,
                                                          @PageableDefault(sort = "inicio", direction = Sort.Direction.DESC)
                                                          Pageable pageable) {
        return service.clientesDoCorretor(corretor.id(), pageable);
    }

    @PostMapping("/api/v1/brokers/me/clients")
    @PreAuthorize("hasRole('CORRETOR')")
    public ResponseEntity<ClienteAtendidoResponse> lead(@AuthenticationPrincipal UsuarioLogado corretor,
                                                        @Valid @RequestBody LeadRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.cadastrarLead(corretor.id(), req));
    }

    @GetMapping("/api/v1/brokers/me/clients/{clientId}")
    @PreAuthorize("hasRole('CORRETOR')")
    public ClienteAtendidoResponse cliente(@AuthenticationPrincipal UsuarioLogado corretor, @PathVariable Long clientId) {
        return service.clienteAtendido(corretor.id(), clientId);
    }

    @PatchMapping("/api/v1/brokers/me/clients/{clientId}")
    @PreAuthorize("hasRole('CORRETOR')")
    public ClienteAtendidoResponse atualizarCliente(@AuthenticationPrincipal UsuarioLogado corretor,
                                                    @PathVariable Long clientId,
                                                    @Valid @RequestBody ClienteAtendidoRequest req) {
        return service.atualizarCliente(corretor.id(), clientId, req);
    }

    /** K: os seus; A: todos, com filtro {@code semCorretor=true} para a fila. */
    @GetMapping("/api/v1/attendances")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public PageResponse<AtendimentoResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                    @RequestParam(defaultValue = "false") boolean semCorretor,
                                                    @RequestParam(required = false) Atendimento.Status status,
                                                    @PageableDefault(sort = "inicio", direction = Sort.Direction.DESC)
                                                    Pageable pageable) {
        return service.listar(usuario, semCorretor, status, pageable);
    }

    @PatchMapping("/api/v1/attendances/{id}")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public AtendimentoResponse atualizar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                         @Valid @RequestBody AtualizarAtendimentoRequest req) {
        return service.atualizar(usuario, id, req);
    }

    @PatchMapping("/api/v1/admin/attendances/{id}/broker")
    @PreAuthorize("hasRole('ADMIN')")
    public AtendimentoResponse transferir(@AuthenticationPrincipal UsuarioLogado admin, @PathVariable Long id,
                                          @Valid @RequestBody TransferirRequest req) {
        return service.transferir(admin.id(), id, req.corretorId());
    }
}
