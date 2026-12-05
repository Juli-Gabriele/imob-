package io.github.imob.imovel.repository;

import io.github.imob.imovel.model.VisualizacaoImovel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface VisualizacaoImovelRepository extends JpaRepository<VisualizacaoImovel, Long> {

    boolean existsByImovelIdAndUsuarioIdAndVistoEmAfter(Long imovelId, Long usuarioId, Instant desde);

    boolean existsByImovelIdAndIpHashAndVistoEmAfter(Long imovelId, String ipHash, Instant desde);
}
