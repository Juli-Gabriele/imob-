package io.github.imob.usuario.repository;

import io.github.imob.usuario.model.Papel;
import io.github.imob.usuario.model.StatusConta;
import io.github.imob.usuario.model.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    @Query("select u from Usuario u left join fetch u.papeis where u.id = :id")
    Optional<Usuario> findComPapeisById(@Param("id") Long id);

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("select count(distinct u) from Usuario u join u.papeis p where p = :papel and u.status = :status")
    long contarPorPapelEStatus(@Param("papel") Papel papel, @Param("status") StatusConta status);

    @Query(value = """
            select distinct u from Usuario u left join u.papeis p
            where (:papel is null or p = :papel)
              and (:status is null or u.status = :status)
              and (:email is null or lower(u.email) like lower(concat('%', :email, '%')))
            """,
            countQuery = """
            select count(distinct u) from Usuario u left join u.papeis p
            where (:papel is null or p = :papel)
              and (:status is null or u.status = :status)
              and (:email is null or lower(u.email) like lower(concat('%', :email, '%')))
            """)
    Page<Usuario> buscar(@Param("papel") Papel papel, @Param("status") StatusConta status,
                         @Param("email") String email, Pageable pageable);
}
