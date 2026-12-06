package io.github.imob.catalogo.repository;

import io.github.imob.catalogo.model.Cidade;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CidadeRepository extends JpaRepository<Cidade, Long> {

    @Query("""
            select c from Cidade c
            where (:uf is null or c.uf = :uf)
              and (:q is null or c.nomeNormalizado like concat('%', :q, '%'))
            """)
    Page<Cidade> buscar(@Param("uf") String uf, @Param("q") String q, Pageable pageable);

    Optional<Cidade> findFirstByUfAndNomeNormalizado(String uf, String nomeNormalizado);
}
