package io.github.imob.catalogo.service;

import io.github.imob.catalogo.dto.CatalogoDtos.BairroResponse;
import io.github.imob.catalogo.dto.CatalogoDtos.CidadeResponse;
import io.github.imob.catalogo.dto.CatalogoDtos.ItemRequest;
import io.github.imob.catalogo.dto.CatalogoDtos.ItemResponse;
import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.catalogo.model.Cidade;
import io.github.imob.catalogo.model.TipoImovel;
import io.github.imob.catalogo.repository.BairroRepository;
import io.github.imob.catalogo.repository.CaracteristicaRepository;
import io.github.imob.catalogo.repository.CidadeRepository;
import io.github.imob.catalogo.repository.TipoImovelRepository;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CatalogoService {

    private final CidadeRepository cidadeRepository;
    private final BairroRepository bairroRepository;
    private final TipoImovelRepository tipoRepository;
    private final CaracteristicaRepository caracteristicaRepository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<ItemResponse> tiposAtivos() {
        return tipoRepository.findByAtivoTrueOrderByNome().stream().map(ItemResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> caracteristicasAtivas() {
        return caracteristicaRepository.findByAtivoTrueOrderByNome().stream().map(ItemResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<CidadeResponse> cidades(String uf, String q, Pageable pageable) {
        String termo = q == null || q.isBlank() ? null : Textos.normalizar(q);
        String estado = uf == null || uf.isBlank() ? null : uf.toUpperCase();
        return PageResponse.of(cidadeRepository.buscar(estado, termo, pageable), CidadeResponse::de);
    }

    @Transactional(readOnly = true)
    public List<BairroResponse> bairros(Long cidadeId) {
        cidade(cidadeId);
        return bairroRepository.findByCidadeIdOrderByNome(cidadeId).stream().map(BairroResponse::de).toList();
    }

    /** Cria a cidade se ainda não existir na UF (comparação sem acento e sem caixa). */
    @Transactional
    public CidadeResponse criarCidade(String nome, String uf) {
        String normalizado = Textos.normalizar(nome);
        return cidadeRepository.findFirstByUfAndNomeNormalizado(uf, normalizado)
                .map(CidadeResponse::de)
                .orElseGet(() -> {
                    Cidade c = new Cidade();
                    c.setNome(nome.trim());
                    c.setNomeNormalizado(normalizado);
                    c.setUf(uf);
                    return CidadeResponse.de(cidadeRepository.save(c));
                });
    }

    /** Cria o bairro se ainda não existir na cidade (comparação sem acento e sem caixa). */
    @Transactional
    public BairroResponse criarBairro(Long cidadeId, String nome) {
        Cidade cidade = cidade(cidadeId);
        String normalizado = Textos.normalizar(nome);
        return bairroRepository.findByCidadeIdAndNomeNormalizado(cidadeId, normalizado)
                .map(BairroResponse::de)
                .orElseGet(() -> {
                    Bairro b = new Bairro();
                    b.setCidade(cidade);
                    b.setNome(nome.trim());
                    b.setNomeNormalizado(normalizado);
                    return BairroResponse.de(bairroRepository.save(b));
                });
    }

    @Transactional(readOnly = true)
    public Bairro bairro(Long id) {
        return bairroRepository.findById(id).orElseThrow(() -> new RegraNegocioException("BAIRRO_INVALIDO",
                "Bairro não encontrado."));
    }

    @Transactional(readOnly = true)
    public TipoImovel tipo(Long id) {
        return tipoRepository.findById(id).filter(TipoImovel::isAtivo)
                .orElseThrow(() -> new RegraNegocioException("TIPO_INVALIDO", "Tipo de imóvel inválido."));
    }

    @Transactional(readOnly = true)
    public List<Caracteristica> caracteristicas(List<Long> ids) {
        return buscarTodos(ids, caracteristicaRepository, "CARACTERISTICA_INVALIDA", "Característica inválida.");
    }

    @Transactional(readOnly = true)
    public List<TipoImovel> tipos(List<Long> ids) {
        return buscarTodos(ids, tipoRepository, "TIPO_INVALIDO", "Tipo de imóvel inválido.");
    }

    @Transactional(readOnly = true)
    public List<Cidade> cidadesPorId(List<Long> ids) {
        return buscarTodos(ids, cidadeRepository, "CIDADE_INVALIDA", "Cidade inválida.");
    }

    @Transactional(readOnly = true)
    public List<Bairro> bairrosPorId(List<Long> ids) {
        return buscarTodos(ids, bairroRepository, "BAIRRO_INVALIDO", "Bairro inválido.");
    }

    private static <T> List<T> buscarTodos(List<Long> ids, JpaRepository<T, Long> repo,
                                           String code, String mensagem) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        List<T> lista = repo.findAllById(ids);
        if (lista.size() != ids.stream().distinct().count()) {
            throw new RegraNegocioException(code, mensagem);
        }
        return lista;
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> todosTipos() {
        return tipoRepository.findAllByOrderByNome().stream().map(ItemResponse::de).toList();
    }

    @Transactional
    public ItemResponse criarTipo(Long adminId, ItemRequest req) {
        if (tipoRepository.existsByNomeIgnoreCase(req.nome().trim())) {
            throw new ConflitoException("DUPLICIDADE", "Já existe um tipo com este nome.");
        }
        TipoImovel t = new TipoImovel();
        t.setNome(req.nome().trim());
        t.setAtivo(req.ativo() == null || req.ativo());
        tipoRepository.save(t);
        auditoria.registrar(adminId, "TIPO_CRIADO", "tipo_imovel", t.getId(), Map.of("nome", t.getNome()));
        return ItemResponse.de(t);
    }

    @Transactional
    public ItemResponse editarTipo(Long adminId, Long id, ItemRequest req) {
        TipoImovel t = tipoRepository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (tipoRepository.existsByNomeIgnoreCaseAndIdNot(req.nome().trim(), id)) {
            throw new ConflitoException("DUPLICIDADE", "Já existe um tipo com este nome.");
        }
        t.setNome(req.nome().trim());
        if (req.ativo() != null) {
            t.setAtivo(req.ativo());
        }
        auditoria.registrar(adminId, "TIPO_EDITADO", "tipo_imovel", id, Map.of("nome", t.getNome(), "ativo", t.isAtivo()));
        return ItemResponse.de(t);
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> todasCaracteristicas() {
        return caracteristicaRepository.findAllByOrderByNome().stream().map(ItemResponse::de).toList();
    }

    @Transactional
    public ItemResponse criarCaracteristica(Long adminId, ItemRequest req) {
        if (caracteristicaRepository.existsByNomeIgnoreCase(req.nome().trim())) {
            throw new ConflitoException("DUPLICIDADE", "Já existe uma característica com este nome.");
        }
        Caracteristica c = new Caracteristica();
        c.setNome(req.nome().trim());
        c.setAtivo(req.ativo() == null || req.ativo());
        caracteristicaRepository.save(c);
        auditoria.registrar(adminId, "CARACTERISTICA_CRIADA", "caracteristica", c.getId(), Map.of("nome", c.getNome()));
        return ItemResponse.de(c);
    }

    @Transactional
    public ItemResponse editarCaracteristica(Long adminId, Long id, ItemRequest req) {
        Caracteristica c = caracteristicaRepository.findById(id).orElseThrow(NaoEncontradoException::new);
        if (caracteristicaRepository.existsByNomeIgnoreCaseAndIdNot(req.nome().trim(), id)) {
            throw new ConflitoException("DUPLICIDADE", "Já existe uma característica com este nome.");
        }
        c.setNome(req.nome().trim());
        if (req.ativo() != null) {
            c.setAtivo(req.ativo());
        }
        auditoria.registrar(adminId, "CARACTERISTICA_EDITADA", "caracteristica", id,
                Map.of("nome", c.getNome(), "ativo", c.isAtivo()));
        return ItemResponse.de(c);
    }

    private Cidade cidade(Long id) {
        return cidadeRepository.findById(id).orElseThrow(() -> new NaoEncontradoException("Cidade não encontrada."));
    }
}
