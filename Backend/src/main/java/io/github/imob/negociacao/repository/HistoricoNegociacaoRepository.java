package io.github.imob.negociacao.repository;

import io.github.imob.negociacao.model.HistoricoNegociacao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoricoNegociacaoRepository extends JpaRepository<HistoricoNegociacao, Long> {

    List<HistoricoNegociacao> findByNegociacaoIdOrderByDataAscIdAsc(Long negociacaoId);

    List<HistoricoNegociacao> findByNegociacaoIdAndInternaFalseOrderByDataAscIdAsc(Long negociacaoId);
}
