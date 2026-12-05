package io.github.imob.favorito.service;

import io.github.imob.favorito.dto.FavoritoResponse;
import io.github.imob.favorito.model.Favorito;
import io.github.imob.favorito.repository.FavoritoRepository;
import io.github.imob.imovel.mapper.ImovelMapper;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.service.DadosPessoaisExportador;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

/** Favoritos sem duplicidade e idempotentes (seção 4.4). */
@Service
@RequiredArgsConstructor
public class FavoritoService implements DadosPessoaisExportador {

    private final FavoritoRepository repository;
    private final ImovelService imovelService;
    private final ImovelMapper imovelMapper;

    @Transactional(readOnly = true)
    public PageResponse<FavoritoResponse> listar(Long clienteId, Pageable pageable) {
        return PageResponse.of(repository.findByClienteId(clienteId, pageable), f -> new FavoritoResponse(
                imovelMapper.resumo(f.getImovel()), f.getImovel().publicado(), Fusos.local(f.getCriadoEm())));
    }

    /** Idempotente: favoritar de novo não duplica. Só imóveis publicados, nunca o próprio (RN11). */
    @Transactional
    public void favoritar(Long clienteId, Long imovelId) {
        if (repository.existsByClienteIdAndImovelId(clienteId, imovelId)) {
            return;
        }
        Imovel imovel = imovelService.obter(imovelId);
        if (!imovel.publicado()) {
            throw new RegraNegocioException("IMOVEL_INDISPONIVEL", "Só imóveis publicados podem ser favoritados.");
        }
        if (imovel.proprietarioId().equals(clienteId)) {
            throw new RegraNegocioException("IMOVEL_PROPRIO", "Você não pode favoritar um imóvel seu.");
        }
        repository.save(new Favorito(clienteId, imovel));
    }

    @Transactional
    public void desfavoritar(Long clienteId, Long imovelId) {
        repository.remover(clienteId, imovelId);
    }

    @EventListener
    @Transactional
    public void aoAnonimizar(ContaEventos.ContaAnonimizada evento) {
        repository.removerDoCliente(evento.usuarioId());
    }

    @Override
    public String secao() {
        return "favoritos";
    }

    @Override
    @Transactional(readOnly = true)
    public Object exportar(Long usuarioId) {
        List<Favorito> favoritos = repository.findByClienteId(usuarioId);
        return favoritos.stream().map(f -> Map.of("imovelId", f.getImovel().getId(),
                "titulo", f.getImovel().getTitulo(), "favoritadoEm", f.getCriadoEm().toString())).toList();
    }
}
