package io.github.imob.notificacao.repository;

import io.github.imob.notificacao.model.Notificacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface NotificacaoRepository extends JpaRepository<Notificacao, Long> {

    Page<Notificacao> findByUsuarioId(Long usuarioId, Pageable pageable);

    Page<Notificacao> findByUsuarioIdAndLidaEmIsNull(Long usuarioId, Pageable pageable);

    long countByUsuarioIdAndLidaEmIsNull(Long usuarioId);

    Optional<Notificacao> findByIdAndUsuarioId(Long id, Long usuarioId);

    @Modifying
    @Query("update Notificacao n set n.lidaEm = :agora where n.usuarioId = :usuarioId and n.lidaEm is null")
    int marcarTodasComoLidas(@Param("usuarioId") Long usuarioId, @Param("agora") Instant agora);

    @Modifying
    @Query("delete from Notificacao n where n.criadaEm < :limite")
    int apagarAntigas(@Param("limite") Instant limite);
}
