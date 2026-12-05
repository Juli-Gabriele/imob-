package io.github.imob.atendimento.repository;

import io.github.imob.atendimento.model.Atendimento;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AtendimentoRepository extends JpaRepository<Atendimento, Long> {

    Optional<Atendimento> findFirstByCorretorIdAndClienteIdAndStatus(Long corretorId, Long clienteId,
                                                                       Atendimento.Status status);

    Optional<Atendimento> findFirstByCorretorIsNullAndClienteIdAndStatus(Long clienteId, Atendimento.Status status);

    boolean existsByCorretorIdAndClienteIdAndStatus(Long corretorId, Long clienteId, Atendimento.Status status);

    @EntityGraph(attributePaths = {"cliente", "corretor"})
    @Query("""
            select a from Atendimento a
            where (:corretorId is null or a.corretor.id = :corretorId)
              and (:semCorretor = false or a.corretor is null)
              and (:status is null or a.status = :status)
            """)
    Page<Atendimento> buscar(@Param("corretorId") Long corretorId, @Param("semCorretor") boolean semCorretor,
                             @Param("status") Atendimento.Status status, Pageable pageable);

    @EntityGraph(attributePaths = {"cliente", "cliente.usuario"})
    Page<Atendimento> findByCorretorIdAndStatus(Long corretorId, Atendimento.Status status, Pageable pageable);
}
