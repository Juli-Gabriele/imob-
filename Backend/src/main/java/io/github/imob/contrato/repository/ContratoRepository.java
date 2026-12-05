package io.github.imob.contrato.repository;

import io.github.imob.contrato.model.Contrato;
import io.github.imob.contrato.model.StatusContrato;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ContratoRepository extends JpaRepository<Contrato, Long> {

    /** Contrato vigente (aguardando assinaturas ou assinado) da negociação. */
    Optional<Contrato> findFirstByNegociacaoIdAndStatusInOrderByIdDesc(Long negociacaoId, Collection<StatusContrato> status);

    Optional<Contrato> findFirstByNegociacaoIdOrderByIdDesc(Long negociacaoId);

    List<Contrato> findByNegociacaoIdInOrderByIdDesc(Collection<Long> negociacaoIds);

    boolean existsByNegociacaoIdAndStatus(Long negociacaoId, StatusContrato status);
}
