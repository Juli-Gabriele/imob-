package io.github.imob.auth.repository;

import io.github.imob.auth.model.TokenSenha;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface TokenSenhaRepository extends JpaRepository<TokenSenha, Long> {

    Optional<TokenSenha> findByTokenHashAndTipo(String tokenHash, TokenSenha.Tipo tipo);

    /** Invalida tokens anteriores do mesmo tipo ao gerar um novo. */
    @Modifying
    @Query("""
            update TokenSenha t set t.usadoEm = :agora
            where t.usuarioId = :usuarioId and t.tipo = :tipo and t.usadoEm is null
            """)
    int invalidarAnteriores(@Param("usuarioId") Long usuarioId, @Param("tipo") TokenSenha.Tipo tipo,
                            @Param("agora") Instant agora);
}
