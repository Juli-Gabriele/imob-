package io.github.imob.compatibilidade.service;

import io.github.imob.atendimento.service.AtendimentoService;
import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.Caracteristica;
import io.github.imob.catalogo.model.Cidade;
import io.github.imob.catalogo.model.TipoImovel;
import io.github.imob.catalogo.service.CatalogoService;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.CriterioAvaliado;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.IdNome;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PesoRequest;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PesoResponse;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PreferenciaRequest;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.PreferenciaResponse;
import io.github.imob.compatibilidade.dto.CompatibilidadeDtos.RecomendacaoResponse;
import io.github.imob.compatibilidade.model.Criterio;
import io.github.imob.compatibilidade.model.PesoCompatibilidade;
import io.github.imob.compatibilidade.model.PreferenciaCliente;
import io.github.imob.compatibilidade.repository.PesoCompatibilidadeRepository;
import io.github.imob.compatibilidade.repository.PreferenciaClienteRepository;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.AvaliacaoCriterio;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.DadosImovel;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Preferencias;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Resultado;
import io.github.imob.compatibilidade.service.CalculadoraCompatibilidade.Situacao;
import io.github.imob.imovel.mapper.ImovelMapper;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.NegocioException;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.event.ContaEventos;
import io.github.imob.usuario.service.DadosPessoaisExportador;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CompatibilidadeService implements DadosPessoaisExportador {

    static final String AVISO = "A nota compara os dados cadastrados e não garante que o imóvel seja adequado.";

    private final PreferenciaClienteRepository preferenciaRepository;
    private final PesoCompatibilidadeRepository pesoRepository;
    private final CatalogoService catalogo;
    private final ImovelService imovelService;
    private final ImovelMapper imovelMapper;
    private final AtendimentoService atendimentoService;
    private final AuditoriaService auditoria;
    private final CalculadoraCompatibilidade calculadora = new CalculadoraCompatibilidade();

    @Transactional(readOnly = true)
    public PreferenciaResponse preferencias(Long clienteId) {
        return resposta(carregar(clienteId));
    }

    @Transactional
    public PreferenciaResponse salvar(Long clienteId, PreferenciaRequest req) {
        PreferenciaCliente p = preferenciaRepository.findByClienteId(clienteId).orElseGet(() -> {
            PreferenciaCliente nova = new PreferenciaCliente();
            nova.setClienteId(clienteId);
            return nova;
        });
        p.setFinalidade(req.finalidade());
        p.setTipos(new HashSet<>(catalogo.tipos(req.tipos())));
        p.setCidades(new HashSet<>(catalogo.cidadesPorId(req.cidades())));
        p.setBairros(new HashSet<>(catalogo.bairrosPorId(req.bairros())));
        p.setCaracteristicas(new HashSet<>(catalogo.caracteristicas(req.caracteristicas())));
        p.setPrecoCompraMin(req.precoCompraMin());
        p.setPrecoCompraMax(req.precoCompraMax());
        p.setPrecoAluguelMin(req.precoAluguelMin());
        p.setPrecoAluguelMax(req.precoAluguelMax());
        p.setPrecoMaxRigido(req.precoMaxRigido());
        p.setQuartosMin(req.quartosMin());
        p.setQuartosMax(req.quartosMax());
        p.setBanheirosMin(req.banheirosMin());
        p.setVagasMin(req.vagasMin());
        p.setAreaMin(req.areaMin());
        p.setAreaMax(req.areaMax());
        p.setAceitaCondominio(req.aceitaCondominio());
        p.setCondominioMax(req.condominioMax());
        return resposta(preferenciaRepository.save(p));
    }

    /** O corretor só lê ou altera preferências de cliente com atendimento ativo com ele (RN23). */
    public void exigirVinculo(Long corretorId, Long clienteId) {
        atendimentoService.exigirVinculo(corretorId, clienteId);
    }

    @Transactional(readOnly = true)
    public PageResponse<RecomendacaoResponse> recomendacoes(Long clienteId, Pageable pageable) {
        PreferenciaCliente p = carregar(clienteId);
        Map<Criterio, Integer> pesos = pesos();
        List<RecomendacaoResponse> todas = new ArrayList<>();
        Map<Long, Imovel> candidatos = new LinkedHashMap<>();
        Set<Long> cidades = cidadesConsideradas(p);
        for (Finalidade f : finalidades(p)) {
            imovelService.publicadosPara(f, cidades).forEach(i -> candidatos.putIfAbsent(i.getId(), i));
        }
        for (Imovel i : candidatos.values()) {
            avaliar(p, i, clienteId, pesos).ifPresent(todas::add);
        }
        todas.sort(Comparator.comparingInt(RecomendacaoResponse::nota).reversed()
                .thenComparing(r -> r.imovel().publicadoEm(), Comparator.nullsLast(Comparator.reverseOrder())));
        int inicio = (int) Math.min(pageable.getOffset(), todas.size());
        int fim = Math.min(inicio + pageable.getPageSize(), todas.size());
        int totalPaginas = pageable.getPageSize() == 0 ? 1 : (int) Math.ceil((double) todas.size() / pageable.getPageSize());
        return new PageResponse<>(todas.subList(inicio, fim), pageable.getPageNumber(), pageable.getPageSize(),
                todas.size(), totalPaginas);
    }

    @Transactional(readOnly = true)
    public RecomendacaoResponse recomendacao(Long clienteId, Long imovelId) {
        PreferenciaCliente p = carregar(clienteId);
        Imovel i = imovelService.obter(imovelId);
        if (!i.publicado()) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        return avaliar(p, i, clienteId, pesos()).orElseGet(() -> new RecomendacaoResponse(imovelMapper.resumo(i), 0, null,
                List.of(), List.of(), List.of(), "O imóvel não atende às preferências eliminatórias. " + AVISO));
    }

    /** Com finalidade AMBAS, vale a finalidade que der a maior nota. */
    private Optional<RecomendacaoResponse> avaliar(PreferenciaCliente p, Imovel i, Long clienteId,
                                                             Map<Criterio, Integer> pesos) {
        if (i.proprietarioId().equals(clienteId)) {
            return Optional.empty();
        }
        RecomendacaoResponse melhor = null;
        for (Finalidade f : finalidades(p)) {
            if (!i.disponivelPara(f)) {
                continue;
            }
            Resultado r = calculadora.calcular(preferenciasPara(p, f), dados(i, f), pesos);
            if (r.eliminado()) {
                continue;
            }
            if (melhor == null || r.nota() > melhor.nota()) {
                melhor = new RecomendacaoResponse(imovelMapper.resumo(i), r.nota(), f,
                        avaliados(r, Situacao.ATENDIDO), avaliados(r, Situacao.PARCIAL),
                        avaliados(r, Situacao.NAO_ATENDIDO), AVISO);
            }
        }
        return Optional.ofNullable(melhor);
    }

    private static List<CriterioAvaliado> avaliados(Resultado r, Situacao s) {
        return r.criterios().stream().filter(c -> c.situacao() == s)
                .map((AvaliacaoCriterio c) -> new CriterioAvaliado(c.criterio(), c.nota())).toList();
    }

    private static List<Finalidade> finalidades(PreferenciaCliente p) {
        return switch (p.getFinalidade()) {
            case COMPRA -> List.of(Finalidade.VENDA);
            case ALUGUEL -> List.of(Finalidade.ALUGUEL);
            case AMBAS -> List.of(Finalidade.VENDA, Finalidade.ALUGUEL);
        };
    }

    /** Cidades informadas mais as cidades dos bairros informados. */
    private static Set<Long> cidadesConsideradas(PreferenciaCliente p) {
        Set<Long> ids = p.getCidades().stream().map(Cidade::getId).collect(Collectors.toSet());
        p.getBairros().forEach(b -> ids.add(b.getCidade().getId()));
        return ids;
    }

    static Preferencias preferenciasPara(PreferenciaCliente p, Finalidade f) {
        boolean venda = f == Finalidade.VENDA;
        return new Preferencias(
                p.getTipos().stream().map(TipoImovel::getId).collect(Collectors.toSet()),
                cidadesConsideradas(p),
                p.getBairros().stream().map(Bairro::getId).collect(Collectors.toSet()),
                venda ? p.getPrecoCompraMin() : p.getPrecoAluguelMin(),
                venda ? p.getPrecoCompraMax() : p.getPrecoAluguelMax(),
                p.isPrecoMaxRigido(), p.getQuartosMin(), p.getQuartosMax(), p.getBanheirosMin(), p.getVagasMin(),
                p.getAreaMin(), p.getAreaMax(), p.getAceitaCondominio(), p.getCondominioMax(),
                p.getCaracteristicas().stream().map(Caracteristica::getId).collect(Collectors.toSet()));
    }

    static DadosImovel dados(Imovel i, Finalidade f) {
        return new DadosImovel(i.getTipo().getId(), i.getBairro().getCidade().getId(), i.getBairro().getId(),
                i.preco(f), i.getCondominio(), i.getQuartos(), i.getBanheiros(), i.getVagas(), i.getAreaTotal(),
                i.getCaracteristicas().stream().map(Caracteristica::getId).collect(Collectors.toSet()));
    }

    @Transactional(readOnly = true)
    public Map<Criterio, Integer> pesos() {
        Map<Criterio, Integer> pesos = new EnumMap<>(Criterio.class);
        for (Criterio c : Criterio.values()) {
            pesos.put(c, c.pesoPadrao());
        }
        pesoRepository.findAll().forEach(p -> pesos.put(p.getCriterio(), p.getPeso()));
        return pesos;
    }

    @Transactional(readOnly = true)
    public List<PesoResponse> listarPesos() {
        return pesos().entrySet().stream()
                .map(e -> new PesoResponse(e.getKey(), e.getValue(), e.getKey().pesoPadrao())).toList();
    }

    @Transactional
    public List<PesoResponse> atualizarPesos(Long adminId, List<PesoRequest> novos) {
        Map<String, Object> dados = new LinkedHashMap<>();
        for (PesoRequest req : novos) {
            PesoCompatibilidade p = pesoRepository.findByCriterio(req.criterio()).orElseGet(() -> {
                PesoCompatibilidade n = new PesoCompatibilidade();
                n.setCriterio(req.criterio());
                return n;
            });
            dados.put(req.criterio().name(), Map.of("de", p.getId() == null ? req.criterio().pesoPadrao() : p.getPeso(),
                    "para", req.peso()));
            p.setPeso(req.peso());
            pesoRepository.save(p);
        }
        auditoria.registrar(adminId, "PESOS_ALTERADOS", "peso_compatibilidade", null, dados);
        return listarPesos();
    }

    @EventListener
    @Transactional
    public void aoAnonimizar(ContaEventos.ContaAnonimizada evento) {
        preferenciaRepository.findByClienteId(evento.usuarioId()).ifPresent(preferenciaRepository::delete);
    }

    @Override
    public String secao() {
        return "preferencias";
    }

    @Override
    @Transactional(readOnly = true)
    public Object exportar(Long usuarioId) {
        return preferenciaRepository.findByClienteId(usuarioId).map(this::resposta).orElse(null);
    }

    private PreferenciaCliente carregar(Long clienteId) {
        return preferenciaRepository.findByClienteId(clienteId).orElseThrow(() ->
                new NegocioException(HttpStatus.NOT_FOUND,
                        "PREFERENCIAS_NAO_CADASTRADAS", "Cadastre suas preferências para ver recomendações."));
    }

    private PreferenciaResponse resposta(PreferenciaCliente p) {
        return new PreferenciaResponse(p.getClienteId(), p.getFinalidade(),
                p.getTipos().stream().map(t -> new IdNome(t.getId(), t.getNome())).toList(),
                p.getCidades().stream().map(c -> new IdNome(c.getId(), c.getNome() + "/" + c.getUf())).toList(),
                p.getBairros().stream().map(b -> new IdNome(b.getId(), b.getNome())).toList(),
                p.getPrecoCompraMin(), p.getPrecoCompraMax(), p.getPrecoAluguelMin(), p.getPrecoAluguelMax(),
                p.isPrecoMaxRigido(), p.getQuartosMin(), p.getQuartosMax(), p.getBanheirosMin(), p.getVagasMin(),
                p.getAreaMin(), p.getAreaMax(), p.getAceitaCondominio(), p.getCondominioMax(),
                p.getCaracteristicas().stream().map(c -> new IdNome(c.getId(), c.getNome())).toList());
    }
}
