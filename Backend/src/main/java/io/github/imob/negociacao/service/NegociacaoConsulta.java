package io.github.imob.negociacao.service;

import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.negociacao.repository.NegociacaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Consultas de negociação usadas pelo módulo de imóveis sem dependência circular
 * com {@link NegociacaoService}.
 */
@Component
@RequiredArgsConstructor
public class NegociacaoConsulta {

    private final NegociacaoRepository repository;

    /** RN21: imóvel com negociação em andamento não pode ser retirado de publicação. */
    @Transactional(readOnly = true)
    public boolean existeEmAndamento(Long imovelId) {
        return repository.existsByImovelIdAndStatus(imovelId, StatusNegociacao.EM_ANDAMENTO);
    }
}
