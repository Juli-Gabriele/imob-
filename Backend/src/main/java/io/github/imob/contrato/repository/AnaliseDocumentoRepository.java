package io.github.imob.contrato.repository;

import io.github.imob.contrato.model.AnaliseDocumento;
import io.github.imob.contrato.model.TipoAnalise;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AnaliseDocumentoRepository extends JpaRepository<AnaliseDocumento, Long> {

    List<AnaliseDocumento> findByNegociacaoId(Long negociacaoId);

    List<AnaliseDocumento> findByNegociacaoIdIn(Collection<Long> negociacaoIds);

    Optional<AnaliseDocumento> findByNegociacaoIdAndTipo(Long negociacaoId, TipoAnalise tipo);
}
