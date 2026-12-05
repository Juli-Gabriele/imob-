package io.github.imob.shared.audit.repository;

import io.github.imob.shared.audit.model.Auditoria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    @Query("""
            select a from Auditoria a
            where (:entidade is null or a.entidade = :entidade)
              and (:entidadeId is null or a.entidadeId = :entidadeId)
              and (:autorId is null or a.autorId = :autorId)
              and (:acao is null or a.acao = :acao)
              and (:inicio is null or a.data >= :inicio)
              and (:fim is null or a.data < :fim)
            """)
    Page<Auditoria> buscar(@Param("entidade") String entidade, @Param("entidadeId") Long entidadeId,
                           @Param("autorId") Long autorId, @Param("acao") String acao,
                           @Param("inicio") Instant inicio, @Param("fim") Instant fim, Pageable pageable);
}
