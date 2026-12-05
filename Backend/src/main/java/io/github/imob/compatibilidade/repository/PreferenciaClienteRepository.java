package io.github.imob.compatibilidade.repository;

import io.github.imob.compatibilidade.model.PreferenciaCliente;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PreferenciaClienteRepository extends JpaRepository<PreferenciaCliente, Long> {

    @EntityGraph(attributePaths = {"tipos", "cidades", "bairros", "bairros.cidade", "caracteristicas"})
    Optional<PreferenciaCliente> findByClienteId(Long clienteId);

    @Modifying
    @Query("delete from PreferenciaCliente p where p.clienteId = :clienteId")
    int removerDoCliente(@Param("clienteId") Long clienteId);
}
