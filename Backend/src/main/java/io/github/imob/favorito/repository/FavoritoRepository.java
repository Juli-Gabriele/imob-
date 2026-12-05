package io.github.imob.favorito.repository;

import io.github.imob.favorito.model.Favorito;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FavoritoRepository extends JpaRepository<Favorito, Long> {

    boolean existsByClienteIdAndImovelId(Long clienteId, Long imovelId);

    @EntityGraph(attributePaths = {"imovel", "imovel.tipo", "imovel.bairro", "imovel.bairro.cidade"})
    Page<Favorito> findByClienteId(Long clienteId, Pageable pageable);

    List<Favorito> findByClienteId(Long clienteId);

    @Modifying
    @Query("delete from Favorito f where f.clienteId = :clienteId and f.imovel.id = :imovelId")
    int remover(@Param("clienteId") Long clienteId, @Param("imovelId") Long imovelId);

    @Modifying
    @Query("delete from Favorito f where f.clienteId = :clienteId")
    int removerDoCliente(@Param("clienteId") Long clienteId);
}
