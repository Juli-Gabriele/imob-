package io.github.imob.catalogo.repository;

import io.github.imob.catalogo.model.ParametroSistema;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ParametroSistemaRepository extends JpaRepository<ParametroSistema, Long> {

    Optional<ParametroSistema> findByChave(String chave);

    List<ParametroSistema> findAllByOrderByChave();
}
