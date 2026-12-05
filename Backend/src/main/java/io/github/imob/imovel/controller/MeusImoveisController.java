package io.github.imob.imovel.controller;

import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.ContatoWhatsapp;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Imóveis")
@RestController
@RequiredArgsConstructor
public class MeusImoveisController {

    private final ImovelService service;

    @GetMapping("/api/v1/owners/me/properties")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public PageResponse<ImovelResumoResponse> doProprietario(@AuthenticationPrincipal UsuarioLogado usuario,
                                                             @PageableDefault(sort = "id", direction = Sort.Direction.DESC)
                                                             Pageable pageable) {
        return service.doProprietario(usuario.id(), pageable);
    }

    /** WhatsApp do corretor responsável por um imóvel do proprietário logado. */
    @GetMapping("/api/v1/owners/me/properties/{id}/broker-contact")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public ContatoWhatsapp contatoCorretor(@AuthenticationPrincipal UsuarioLogado usuario, @PathVariable Long id) {
        return service.contatoCorretor(usuario, id);
    }

    @GetMapping("/api/v1/brokers/me/properties")
    @PreAuthorize("hasRole('CORRETOR')")
    public PageResponse<ImovelResumoResponse> doCorretor(@AuthenticationPrincipal UsuarioLogado usuario,
                                                         @PageableDefault(sort = "id", direction = Sort.Direction.DESC)
                                                         Pageable pageable) {
        return service.doCorretor(usuario.id(), pageable);
    }
}
