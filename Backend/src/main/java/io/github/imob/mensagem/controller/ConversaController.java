package io.github.imob.mensagem.controller;

import io.github.imob.mensagem.dto.MensagemDtos.ConversaResponse;
import io.github.imob.mensagem.dto.MensagemDtos.IniciarConversaRequest;
import io.github.imob.mensagem.dto.MensagemDtos.MensagemRequest;
import io.github.imob.mensagem.dto.MensagemDtos.MensagemResponse;
import io.github.imob.mensagem.service.MensagemService;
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

import java.util.List;

/**
 * Conversas (seção 11.7). Sem tempo real no escopo inicial: o Angular consulta novas
 * mensagens a cada 15 segundos com {@code ?after=<último id>}.
 */
@Tag(name = "Mensagens")
@RestController
@RequestMapping("/api/v1/conversations")
@RequiredArgsConstructor
public class ConversaController {

    private final MensagemService service;

    @GetMapping
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public PageResponse<ConversaResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                 @PageableDefault(sort = "ultimaMensagemEm", direction = Sort.Direction.DESC)
                                                 Pageable pageable) {
        return service.listar(usuario, pageable);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<ConversaResponse> iniciar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                    @RequestBody IniciarConversaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.iniciar(usuario, req));
    }

    @GetMapping("/{id}/messages")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR','ADMIN')")
    public List<MensagemResponse> mensagens(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                            @RequestParam(name = "after", required = false) Long apos,
                                            @PageableDefault(size = 50) Pageable pageable) {
        return service.mensagens(usuario, id, apos, pageable);
    }

    @PostMapping("/{id}/messages")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<MensagemResponse> enviar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                                   @Valid @RequestBody MensagemRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.enviar(usuario, id, req.conteudo()));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<Void> lidas(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        service.marcarLidas(usuario, id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR')")
    public ResponseEntity<Void> arquivar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        service.arquivar(usuario, id);
        return ResponseEntity.noContent().build();
    }
}
