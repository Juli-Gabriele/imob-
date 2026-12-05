package io.github.imob.imovel.repository;

import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusAprovacao;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ImovelRepository extends JpaRepository<Imovel, Long>, JpaSpecificationExecutor<Imovel> {

    @EntityGraph(attributePaths = {"tipo", "bairro", "bairro.cidade", "proprietario", "corretor"})
    @Query("select i from Imovel i where i.id = :id")
    Optional<Imovel> buscarCompleto(@Param("id") Long id);

    /** Lock pessimista usado na aceitação de proposta (seção 4.8). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Imovel i where i.id = :id")
    Optional<Imovel> buscarParaAtualizar(@Param("id") Long id);

    @EntityGraph(attributePaths = {"tipo", "bairro", "bairro.cidade"})
    Page<Imovel> findByProprietarioId(Long proprietarioId, Pageable pageable);

    @EntityGraph(attributePaths = {"tipo", "bairro", "bairro.cidade"})
    Page<Imovel> findByCorretorId(Long corretorId, Pageable pageable);

    @EntityGraph(attributePaths = {"tipo", "bairro", "bairro.cidade", "proprietario"})
    Page<Imovel> findByStatusAprovacao(StatusAprovacao status, Pageable pageable);

    @Query("update Imovel i set i.visualizacoes = i.visualizacoes + 1 where i.id = :id")
    @org.springframework.data.jpa.repository.Modifying
    void incrementarVisualizacoes(@Param("id") Long id);
}
