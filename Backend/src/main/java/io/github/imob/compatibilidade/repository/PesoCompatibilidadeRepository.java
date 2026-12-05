package io.github.imob.compatibilidade.repository;

import io.github.imob.compatibilidade.model.Criterio;
import io.github.imob.compatibilidade.model.PesoCompatibilidade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PesoCompatibilidadeRepository extends JpaRepository<PesoCompatibilidade, Long> {

    Optional<PesoCompatibilidade> findByCriterio(Criterio criterio);
}
