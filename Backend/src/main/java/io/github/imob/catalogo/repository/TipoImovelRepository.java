package io.github.imob.catalogo.repository;

import io.github.imob.catalogo.model.TipoImovel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TipoImovelRepository extends JpaRepository<TipoImovel, Long> {

    List<TipoImovel> findByAtivoTrueOrderByNome();

    List<TipoImovel> findAllByOrderByNome();

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, Long id);
}
