package io.github.imob.corretor.repository;

import io.github.imob.corretor.model.Corretor;
import io.github.imob.usuario.model.StatusConta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CorretorRepository extends JpaRepository<Corretor, Long> {

    boolean existsByCpf(String cpf);

    boolean existsByCreciAndCreciUf(String creci, String creciUf);

    boolean existsByCpfAndIdNot(String cpf, Long id);

    boolean existsByCreciAndCreciUfAndIdNot(String creci, String creciUf, Long id);

    List<Corretor> findByUsuarioStatusOrderByNomeAsc(StatusConta status);
}
