package io.github.imob.negociacao.repository;

import io.github.imob.negociacao.model.Negociacao;
import io.github.imob.negociacao.model.StatusNegociacao;
import io.github.imob.proposta.model.Proposta;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NegociacaoRepository extends JpaRepository<Negociacao, Long> {

    boolean existsByImovelIdAndStatus(Long imovelId, StatusNegociacao status);

    @Query("""
            select count(n) > 0 from Negociacao n
            where n.status = io.github.imob.negociacao.model.StatusNegociacao.EM_ANDAMENTO
              and (n.cliente.id = :usuarioId or n.proprietario.id = :usuarioId)
            """)
    boolean existeEmAndamentoComParte(@Param("usuarioId") Long usuarioId);

    Optional<Negociacao> findFirstByImovelIdAndClienteIdAndTipoAndStatus(Long imovelId, Long clienteId,
                                                                          Proposta.Tipo tipo, StatusNegociacao status);

    @EntityGraph(attributePaths = {"imovel", "cliente", "proprietario", "corretor"})
    @Query("""
            select n from Negociacao n
            where (:corretorId is null or n.corretor.id = :corretorId)
              and (:parteId is null or n.cliente.id = :parteId or n.proprietario.id = :parteId)
              and (:status is null or n.status = :status)
            """)
    Page<Negociacao> buscar(@Param("corretorId") Long corretorId, @Param("parteId") Long parteId,
                            @Param("status") StatusNegociacao status, Pageable pageable);

    @EntityGraph(attributePaths = {"imovel"})
    List<Negociacao> findByClienteId(Long clienteId);
}
