package io.github.imob.mensagem.repository;

import io.github.imob.mensagem.model.Conversa;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConversaRepository extends JpaRepository<Conversa, Long> {

    Optional<Conversa> findFirstByClienteIdAndImovelIdAndStatus(Long clienteId, Long imovelId, Conversa.Status status);

    Optional<Conversa> findFirstByClienteIdAndCorretorIdAndImovelIdAndStatus(Long clienteId, Long corretorId,
                                                                            Long imovelId, Conversa.Status status);

    Optional<Conversa> findFirstByClienteIdAndCorretorIdAndImovelIsNullAndStatus(Long clienteId, Long corretorId,
                                                                                 Conversa.Status status);

    @EntityGraph(attributePaths = {"cliente", "corretor", "imovel"})
    Page<Conversa> findByClienteId(Long clienteId, Pageable pageable);

    @EntityGraph(attributePaths = {"cliente", "corretor", "imovel"})
    Page<Conversa> findByCorretorId(Long corretorId, Pageable pageable);

    List<Conversa> findByAtendimentoId(Long atendimentoId);
}
