package io.github.imob.shared.audit.controller;

import io.github.imob.shared.audit.repository.AuditoriaRepository;
import io.github.imob.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.OffsetDateTime;

@Tag(name = "Administração")
@RestController
@RequestMapping("/api/v1/admin/audit")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AuditoriaController {

    private final AuditoriaRepository repository;

    public record AuditoriaResponse(Long id, Long autorId, String acao, String entidade, Long entidadeId,
                                    String dadosJson, String ip, Instant data) {
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<AuditoriaResponse> listar(
            @RequestParam(required = false) String entidade,
            @RequestParam(required = false) Long entidadeId,
            @RequestParam(required = false) Long autorId,
            @RequestParam(required = false) String acao,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime fim,
            @PageableDefault(sort = "data", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return PageResponse.of(repository.buscar(entidade, entidadeId, autorId, acao,
                        inicio == null ? null : inicio.toInstant(), fim == null ? null : fim.toInstant(), pageable),
                a -> new AuditoriaResponse(a.getId(), a.getAutorId(), a.getAcao(), a.getEntidade(),
                        a.getEntidadeId(), a.getDadosJson(), a.getIp(), a.getData()));
    }
}
