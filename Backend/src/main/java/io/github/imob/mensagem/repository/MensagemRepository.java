package io.github.imob.mensagem.repository;

import io.github.imob.mensagem.model.Mensagem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface MensagemRepository extends JpaRepository<Mensagem, Long> {

    Page<Mensagem> findByConversaId(Long conversaId, Pageable pageable);

    List<Mensagem> findTop100ByConversaIdAndIdGreaterThanOrderByIdAsc(Long conversaId, Long aposId);

    @Query("select count(m) from Mensagem m where m.conversa.id = :conversaId and m.remetenteId <> :usuarioId and m.lidaEm is null")
    long naoLidas(@Param("conversaId") Long conversaId, @Param("usuarioId") Long usuarioId);

    @Modifying
    @Query("""
            update Mensagem m set m.lidaEm = :agora
            where m.conversa.id = :conversaId and m.remetenteId <> :usuarioId and m.lidaEm is null
            """)
    int marcarLidas(@Param("conversaId") Long conversaId, @Param("usuarioId") Long usuarioId, @Param("agora") Instant agora);
}
