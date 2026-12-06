package io.github.imob.corretor.controller;

import io.github.imob.corretor.dto.CorretorDtos.CorretorContatoResponse;
import io.github.imob.corretor.service.CorretorService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Corretores")
@RestController
@RequiredArgsConstructor
public class CorretorController {

    private final CorretorService service;

    /** Lista de corretores para o cliente falar pelo WhatsApp. */
    @GetMapping("/api/v1/brokers/contacts")
    @PreAuthorize("hasAnyRole('CLIENTE','CORRETOR','ADMIN')")
    public List<CorretorContatoResponse> contatos() {
        return service.contatos();
    }
}
