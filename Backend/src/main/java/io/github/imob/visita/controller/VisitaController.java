package io.github.imob.visita.controller;

import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.visita.dto.VisitaDtos.CancelarRequest;
import io.github.imob.visita.dto.VisitaDtos.HorarioLivre;
import io.github.imob.visita.dto.VisitaDtos.ReagendarRequest;
import io.github.imob.visita.dto.VisitaDtos.ResultadoRequest;
import io.github.imob.visita.dto.VisitaDtos.SolicitarVisitaRequest;
import io.github.imob.visita.dto.VisitaDtos.VisitaResponse;
import io.github.imob.visita.model.StatusVisita;
import io.github.imob.visita.service.VisitaService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

@Tag(name = "Visitas")
@RestController
@RequiredArgsConstructor
public class VisitaController {

    private final VisitaService service;

    @PostMapping("/api/v1/visits")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<VisitaResponse> solicitar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                    @Valid @RequestBody SolicitarVisitaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.solicitar(usuario, req));
    }

    /** Lista conforme o perfil. {@code pendentes=true}: confirmadas que passaram do horário sem resultado. */
    @GetMapping("/api/v1/visits")
    public PageResponse<VisitaResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                               @RequestParam(required = false) Long propertyId,
                                               @RequestParam(required = false) StatusVisita status,
                                               @RequestParam(required = false)
                                               @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime desde,
                                               @RequestParam(required = false)
                                               @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime ate,
                                               @RequestParam(defaultValue = "false") boolean pendentes,
                                               @PageableDefault(sort = "inicioSolicitado", direction = Sort.Direction.ASC)
                                               Pageable pageable) {
        return service.listar(usuario, propertyId, status, desde, ate, pendentes, pageable);
    }

    @GetMapping("/api/v1/visits/{id}")
    public VisitaResponse detalhe(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.detalhe(usuario, id);
    }

    @GetMapping("/api/v1/properties/{id}/available-slots")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public List<HorarioLivre> horarios(@PathVariable Long id,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.horariosLivres(id, date);
    }

    /** O proprietário (ou o admin) confirma a solicitação; num reagendamento, confirma a outra parte. */
    @PatchMapping("/api/v1/visits/{id}/confirm")
    @PreAuthorize("hasAnyRole('CLIENTE','PROPRIETARIO','CORRETOR','ADMIN')")
    public VisitaResponse confirmar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.confirmar(usuario, id);
    }

    @PatchMapping("/api/v1/visits/{id}/reschedule")
    @PreAuthorize("hasAnyRole('CLIENTE','PROPRIETARIO')")
    public VisitaResponse reagendar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                    @Valid @RequestBody ReagendarRequest req) {
        return service.reagendar(usuario, id, req);
    }

    @PatchMapping("/api/v1/visits/{id}/cancel")
    public VisitaResponse cancelar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                   @Valid @RequestBody CancelarRequest req) {
        return service.cancelar(usuario, id, req);
    }

    @PatchMapping("/api/v1/visits/{id}/result")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public VisitaResponse resultado(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                    @Valid @RequestBody ResultadoRequest req) {
        return service.resultado(usuario, id, req);
    }
}
