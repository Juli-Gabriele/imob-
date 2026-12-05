package io.github.imob.proprietario.repository;

import io.github.imob.proprietario.model.Proprietario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProprietarioRepository extends JpaRepository<Proprietario, Long> {

    boolean existsByCpf(String cpf);

    boolean existsByCnpj(String cnpj);
}
