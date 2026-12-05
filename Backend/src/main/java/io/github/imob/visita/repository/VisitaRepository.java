package io.github.imob.visita.repository;

import io.github.imob.imovel.model.Finalidade;
import io.github.imob.visita.model.StatusVisita;
import io.github.imob.visita.model.Visita;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface VisitaRepository extends JpaRepository<Visita, Long> {

    boolean existsByClienteIdAndImovelIdAndStatusIn(Long clienteId, Long imovelId, Collection<StatusVisita> status);

    /** Lock pessimista nas visitas confirmadas do imóvel durante a checagem de conflito (seção 4.7). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select v from Visita v
            where v.imovel.id = :imovelId and v.status = io.github.imob.visita.model.StatusVisita.CONFIRMADA
              and v.inicioConfirmado < :ate and v.inicioConfirmado > :desde
            """)
    List<Visita> confirmadasDoImovelParaAtualizar(@Param("imovelId") Long imovelId, @Param("desde") Instant desde,
                                                  @Param("ate") Instant ate);

    @Query("""
            select v from Visita v
            where v.imovel.id = :imovelId and v.status = io.github.imob.visita.model.StatusVisita.CONFIRMADA
              and v.inicioConfirmado < :ate and v.inicioConfirmado > :desde
            """)
    List<Visita> confirmadasDoImovel(@Param("imovelId") Long imovelId, @Param("desde") Instant desde,
                                     @Param("ate") Instant ate);

    @Query("""
            select v from Visita v
            where v.corretor.id = :corretorId and v.status = io.github.imob.visita.model.StatusVisita.CONFIRMADA
              and v.inicioConfirmado < :ate and v.inicioConfirmado > :desde
            """)
    List<Visita> confirmadasDoCorretor(@Param("corretorId") Long corretorId, @Param("desde") Instant desde,
                                       @Param("ate") Instant ate);

    @EntityGraph(attributePaths = {"cliente", "imovel", "corretor"})
    @Query("""
            select v from Visita v
            where (:parteId is null or v.cliente.id = :parteId or v.imovel.proprietario.id = :parteId)
              and (:corretorId is null or v.corretor.id = :corretorId or v.imovel.corretor.id = :corretorId)
              and (:imovelId is null or v.imovel.id = :imovelId)
              and (:status is null or v.status = :status)
              and (:desde is null or v.inicioSolicitado >= :desde)
              and (:ate is null or v.inicioSolicitado < :ate)
              and (:pendentes = false or (v.status = io.github.imob.visita.model.StatusVisita.CONFIRMADA
                                          and v.inicioConfirmado < :agora))
            """)
    Page<Visita> buscar(@Param("parteId") Long parteId, @Param("corretorId") Long corretorId,
                        @Param("imovelId") Long imovelId,
                        @Param("status") StatusVisita status, @Param("desde") Instant desde, @Param("ate") Instant ate,
                        @Param("pendentes") boolean pendentes, @Param("agora") Instant agora, Pageable pageable);

    @Query("""
            select v from Visita v
            where v.imovel.id = :imovelId and v.status in :status and v.inicioSolicitado > :agora
              and (:finalidade is null or v.finalidade = :finalidade)
            """)
    List<Visita> futurasAtivas(@Param("imovelId") Long imovelId, @Param("status") Collection<StatusVisita> status,
                               @Param("agora") Instant agora, @Param("finalidade") Finalidade finalidade);

    @EntityGraph(attributePaths = {"imovel"})
    List<Visita> findByClienteId(Long clienteId);
}
