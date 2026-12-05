package io.github.imob.notificacao.controller;

import io.github.imob.notificacao.dto.NotificacaoResponse;
import io.github.imob.notificacao.service.NotificacaoService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Tag(name = "Notificações")
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificacaoController {

    private final NotificacaoService service;

    @GetMapping
    public PageResponse<NotificacaoResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                    @RequestParam(defaultValue = "false") boolean unread,
                                                    @PageableDefault(sort = "criadaEm", direction = Sort.Direction.DESC)
                                                    Pageable pageable) {
        return service.listar(usuario.id(), unread, pageable);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> contador(@AuthenticationPrincipal UsuarioLogado usuario) {
        return Map.of("count", service.naoLidas(usuario.id()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> lida(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        service.marcarLida(usuario.id(), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> todasLidas(@AuthenticationPrincipal UsuarioLogado usuario) {
        service.marcarTodasLidas(usuario.id());
        return ResponseEntity.noContent().build();
    }
}
