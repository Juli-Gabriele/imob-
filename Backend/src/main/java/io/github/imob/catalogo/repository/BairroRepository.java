package io.github.imob.catalogo.repository;

import io.github.imob.catalogo.model.Bairro;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BairroRepository extends JpaRepository<Bairro, Long> {

    List<Bairro> findByCidadeIdOrderByNome(Long cidadeId);

    Optional<Bairro> findByCidadeIdAndNomeNormalizado(Long cidadeId, String nomeNormalizado);
}
