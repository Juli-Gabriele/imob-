package io.github.imob.proposta.repository;

import io.github.imob.proposta.model.Proposta;
import io.github.imob.proposta.model.StatusProposta;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface PropostaRepository extends JpaRepository<Proposta, Long> {

    boolean existsByClienteIdAndImovelIdAndTipoAndStatusIn(Long clienteId, Long imovelId, Proposta.Tipo tipo,
                                                          Collection<StatusProposta> status);

    List<Proposta> findByImovelIdAndTipoAndStatusIn(Long imovelId, Proposta.Tipo tipo, Collection<StatusProposta> status);

    List<Proposta> findByImovelIdAndStatusIn(Long imovelId, Collection<StatusProposta> status);

    List<Proposta> findByStatusInAndValidadeBefore(Collection<StatusProposta> status, Instant limite);

    List<Proposta> findByPropostaOrigemId(Long origemId);

    @EntityGraph(attributePaths = {"imovel"})
    List<Proposta> findByClienteId(Long clienteId);

    @EntityGraph(attributePaths = {"cliente", "imovel", "corretor", "proprietario"})
    @Query("""
            select p from Proposta p
            where (:parteId is null or p.cliente.id = :parteId or p.proprietario.id = :parteId)
              and (:corretorId is null or p.corretor.id = :corretorId or p.imovel.corretor.id = :corretorId)
              and (:imovelId is null or p.imovel.id = :imovelId)
              and (:status is null or p.status = :status)
            """)
    Page<Proposta> buscar(@Param("parteId") Long parteId, @Param("corretorId") Long corretorId,
                          @Param("imovelId") Long imovelId, @Param("status") StatusProposta status, Pageable pageable);
}
