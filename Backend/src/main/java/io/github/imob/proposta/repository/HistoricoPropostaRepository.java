package io.github.imob.proposta.repository;

import io.github.imob.proposta.model.HistoricoProposta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoricoPropostaRepository extends JpaRepository<HistoricoProposta, Long> {

    List<HistoricoProposta> findByPropostaIdOrderByDataAscIdAsc(Long propostaId);
}
