package io.github.imob.relatorio.controller;

import io.github.imob.relatorio.service.RelatorioService;
import io.github.imob.shared.security.UsuarioLogado;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

@Tag(name = "Relatórios")
@RestController
@RequiredArgsConstructor
public class RelatorioController {

    private final RelatorioService service;

    /** {@code tipo}: properties, clients, visits, proposals, negotiations ou brokers. Período de até 12 meses. */
    @GetMapping("/api/v1/admin/reports/{tipo}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> relatorio(@PathVariable String tipo,
                                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                         @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.relatorio(tipo, RelatorioService.periodo(inicio, fim));
    }

    @GetMapping("/api/v1/owners/me/properties/{id}/stats")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public Map<String, Object> imovel(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.indicadoresImovel(usuario, id);
    }

    @GetMapping("/api/v1/brokers/me/stats")
    @PreAuthorize("hasRole('CORRETOR')")
    public Map<String, Object> corretor(@AuthenticationPrincipal UsuarioLogado usuario) {
        return service.indicadoresCorretor(usuario.id());
    }
}
