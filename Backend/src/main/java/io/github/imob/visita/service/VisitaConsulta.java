package io.github.imob.visita.service;

import io.github.imob.visita.model.StatusVisita;
import io.github.imob.visita.repository.VisitaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Consultas de visita usadas por outros módulos sem criar dependência circular
 * com {@link VisitaService} (que depende do módulo de imóveis).
 */
@Component
@RequiredArgsConstructor
public class VisitaConsulta {

    private final VisitaRepository repository;

    /** Endereço completo para o cliente só após visita confirmada (seção 3). */
    @Transactional(readOnly = true)
    public boolean clienteTemVisitaConfirmada(Long clienteId, Long imovelId) {
        return repository.existsByClienteIdAndImovelIdAndStatusIn(clienteId, imovelId,
                List.of(StatusVisita.CONFIRMADA, StatusVisita.CONCLUIDA));
    }
}
