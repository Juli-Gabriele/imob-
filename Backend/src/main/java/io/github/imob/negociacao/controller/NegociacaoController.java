package io.github.imob.negociacao.controller;

import io.github.imob.negociacao.dto.NegociacaoDtos.CancelarRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.ConcluirRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.CriarNegociacaoRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.EtapaRequest;
import io.github.imob.negociacao.dto.NegociacaoDtos.NegociacaoDetalheResponse;
import io.github.imob.negociacao.dto.NegociacaoDtos.NegociacaoResponse;
import io.github.imob.negociacao.dto.NegociacaoDtos.NotaRequest;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.negociacao.service.NegociacaoService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.ContatoWhatsapp;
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

@Tag(name = "Negociações")
@RestController
@RequestMapping("/api/v1/negotiations")
@RequiredArgsConstructor
public class NegociacaoController {

    private final NegociacaoService service;

    @PostMapping
    @PreAuthorize("hasRole('CORRETOR')")
    public ResponseEntity<NegociacaoResponse> criar(@AuthenticationPrincipal UsuarioLogado corretor,
                                                    @Valid @RequestBody CriarNegociacaoRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(corretor, req));
    }

    @GetMapping
    public PageResponse<NegociacaoResponse> listar(@AuthenticationPrincipal UsuarioLogado usuario,
                                                   @RequestParam(required = false) StatusNegociacao status,
                                                   @PageableDefault(sort = "inicio", direction = Sort.Direction.DESC)
                                                   Pageable pageable) {
        return service.listar(usuario, status, pageable);
    }

    @GetMapping("/{id}")
    public NegociacaoDetalheResponse detalhe(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.detalhe(usuario, id);
    }

    /** Contatos de WhatsApp das outras partes, conforme o papel do usuário na negociação. */
    @GetMapping("/{id}/contacts")
    public List<ContatoWhatsapp> contatos(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.contatos(usuario, id);
    }

    @PatchMapping("/{id}/stage")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public NegociacaoResponse etapa(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                    @Valid @RequestBody EtapaRequest req) {
        return service.mudarEtapa(usuario, id, req);
    }

    @PostMapping("/{id}/notes")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public ResponseEntity<Void> nota(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                     @Valid @RequestBody NotaRequest req) {
        service.observacaoInterna(usuario, id, req.observacao());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PatchMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public NegociacaoResponse concluir(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                       @Valid @RequestBody ConcluirRequest req) {
        return service.concluir(usuario, id, req);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('CORRETOR','ADMIN')")
    public NegociacaoResponse cancelar(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id,
                                       @Valid @RequestBody CancelarRequest req) {
        return service.cancelar(usuario, id, req);
    }
}
