package io.github.imob.catalogo.repository;

import io.github.imob.catalogo.model.Caracteristica;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CaracteristicaRepository extends JpaRepository<Caracteristica, Long> {

    List<Caracteristica> findByAtivoTrueOrderByNome();

    List<Caracteristica> findAllByOrderByNome();

    boolean existsByNomeIgnoreCase(String nome);

    boolean existsByNomeIgnoreCaseAndIdNot(String nome, Long id);
}
