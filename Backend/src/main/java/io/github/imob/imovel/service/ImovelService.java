package io.github.imob.imovel.service;

import io.github.imob.catalogo.model.Bairro;
import io.github.imob.catalogo.model.TipoImovel;
import io.github.imob.catalogo.service.CatalogoService;
import io.github.imob.corretor.model.Corretor;
import io.github.imob.corretor.service.CorretorService;
import io.github.imob.imovel.dto.ImovelDtos.DisponibilidadeRequest;
import io.github.imob.imovel.dto.ImovelDtos.FiltroBusca;
import io.github.imob.imovel.dto.ImovelDtos.ImovelDetalheResponse;
import io.github.imob.imovel.dto.ImovelDtos.ImovelRequest;
import io.github.imob.imovel.dto.ImovelDtos.ImovelResumoResponse;
import io.github.imob.imovel.event.ImovelEventos;
import io.github.imob.imovel.mapper.ImovelMapper;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.model.StatusAprovacao;
import io.github.imob.imovel.model.StatusDisponibilidade;
import io.github.imob.imovel.model.VisualizacaoImovel;
import io.github.imob.imovel.repository.ImovelRepository;
import io.github.imob.imovel.repository.ImovelSpecifications;
import io.github.imob.imovel.repository.VisualizacaoImovelRepository;
import io.github.imob.negociacao.service.NegociacaoConsulta;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.proprietario.model.Proprietario;
import io.github.imob.proprietario.service.ProprietarioService;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.AcessoNegadoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.exception.TransicaoInvalidaException;
import io.github.imob.shared.persistence.Textos;
import io.github.imob.shared.security.Hashes;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.ContatoWhatsapp;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.model.Papel;
import io.github.imob.visita.service.VisitaConsulta;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ImovelService {

    private static final Duration JANELA_VISUALIZACAO = Duration.ofHours(24);

    private final ImovelRepository repository;
    private final VisualizacaoImovelRepository visualizacaoRepository;
    private final ProprietarioService proprietarioService;
    private final CorretorService corretorService;
    private final CatalogoService catalogo;
    private final ImovelMapper mapper;
    private final ImovelAcesso acesso;
    private final VisitaConsulta visitaConsulta;
    private final NegociacaoConsulta negociacaoConsulta;
    private final AuditoriaService auditoria;
    private final ApplicationEventPublisher eventos;

    @Transactional(readOnly = true)
    public PageResponse<ImovelResumoResponse> buscar(FiltroBusca filtro, Pageable pageable) {
        Pageable ordenado = ordenacaoBusca(pageable, filtro.finalidade());
        return PageResponse.of(repository.findAll(ImovelSpecifications.busca(filtro), ordenado), mapper::resumo);
    }

    /**
     * Detalhe público. Quem gerencia o imóvel vê também os não publicados. Cada visualização
     * pública soma 1, no máximo uma vez por usuário ou IP a cada 24 horas.
     */
    @Transactional
    public ImovelDetalheResponse detalhe(Long id, UsuarioLogado usuario, String ip) {
        Imovel i = repository.buscarCompleto(id).orElseThrow(() -> new NaoEncontradoException("Imóvel não encontrado."));
        boolean gestao = acesso.podeGerenciar(usuario, i);
        if (!gestao && !i.publicado()) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        if (!gestao) {
            contarVisualizacao(i, usuario, ip);
        }
        return mapper.detalhe(i, enderecoCompleto(usuario, i, gestao), gestao);
    }

    /** Matriz da seção 3: cliente só após visita confirmada; corretor e admin sempre; proprietário o próprio. */
    private boolean enderecoCompleto(UsuarioLogado u, Imovel i, boolean gestao) {
        if (gestao || (u != null && (u.admin() || u.corretor()))) {
            return true;
        }
        return u != null && u.cliente() && visitaConsulta.clienteTemVisitaConfirmada(u.id(), i.getId());
    }

    private void contarVisualizacao(Imovel i, UsuarioLogado u, String ip) {
        Instant desde = Instant.now().minus(JANELA_VISUALIZACAO);
        String ipHash = ip == null ? null : Hashes.sha256(ip);
        boolean jaVisto = u != null
                ? visualizacaoRepository.existsByImovelIdAndUsuarioIdAndVistoEmAfter(i.getId(), u.id(), desde)
                : ipHash != null && visualizacaoRepository.existsByImovelIdAndIpHashAndVistoEmAfter(i.getId(), ipHash, desde);
        if (!jaVisto) {
            visualizacaoRepository.save(new VisualizacaoImovel(i.getId(), u == null ? null : u.id(), u == null ? ipHash : null));
            repository.incrementarVisualizacoes(i.getId());
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ImovelResumoResponse> doProprietario(Long proprietarioId, Pageable pageable) {
        return PageResponse.of(repository.findByProprietarioId(proprietarioId, pageable), mapper::resumo);
    }

    /** WhatsApp do corretor responsável pelo imóvel, só para o proprietário dono (demais: 404). */
    @Transactional(readOnly = true)
    public ContatoWhatsapp contatoCorretor(UsuarioLogado u, Long id) {
        Imovel i = obter(id);
        if (!acesso.dono(u, i)) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        Corretor c = i.getCorretor();
        return c == null ? ContatoWhatsapp.naoAssociado(Papel.CORRETOR)
                : ContatoWhatsapp.de(Papel.CORRETOR, c.getNome(), c.getTelefone(),
                "Olá! Sou proprietário do imóvel \"" + i.getTitulo() + "\" e falo pelo Imob+.");
    }

    @Transactional(readOnly = true)
    public PageResponse<ImovelResumoResponse> doCorretor(Long corretorId, Pageable pageable) {
        return PageResponse.of(repository.findByCorretorId(corretorId, pageable), mapper::resumo);
    }

    @Transactional(readOnly = true)
    public PageResponse<ImovelResumoResponse> porAprovacao(StatusAprovacao status, Pageable pageable) {
        return PageResponse.of(repository.findByStatusAprovacao(status, pageable), mapper::resumo);
    }

    /** Cria um rascunho. Corretor e admin informam o proprietário; o corretor vira o responsável. */
    @Transactional
    public ImovelDetalheResponse criar(UsuarioLogado u, ImovelRequest req) {
        Proprietario proprietario;
        Corretor corretor = null;
        if (u.admin() || u.corretor()) {
            if (req.proprietarioId() == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe o proprietário do imóvel (proprietarioId).");
            }
            proprietario = proprietarioService.buscar(req.proprietarioId())
                    .orElseThrow(() -> new RegraNegocioException("PROPRIETARIO_INVALIDO", "Proprietário não encontrado."));
            if (u.corretor()) {
                corretor = corretorService.obter(u.id());
            }
        } else if (u.proprietario()) {
            proprietario = proprietarioService.obter(u.id());
            if (req.corretorId() != null) {
                corretor = corretorService.obterAtivo(req.corretorId());
            }
        } else {
            throw new AcessoNegadoException("Só proprietário, corretor ou admin cadastram imóveis.");
        }
        Imovel i = new Imovel();
        i.setProprietario(proprietario);
        i.setCorretor(corretor);
        aplicar(i, req);
        repository.save(i);
        auditoria.registrar(u.id(), "IMOVEL_CRIADO", "imovel", i.getId(), Map.of("proprietarioId", proprietario.getId()));
        if (corretor != null && !u.corretor()) {
            avisarCorretor(corretor.getId(), i);
        }
        return mapper.detalhe(i, true, true);
    }

    /**
     * Edita. Mudar tipo, endereço ou finalidades de um imóvel aprovado o devolve para
     * PENDENTE (transição do sistema). Texto, preço, características e imagens não.
     */
    @Transactional
    public ImovelDetalheResponse editar(UsuarioLogado u, Long id, ImovelRequest req) {
        Imovel i = obterGerenciavel(u, id);
        if (i.getStatusAprovacao() == StatusAprovacao.PENDENTE && !u.admin()) {
            throw new RegraNegocioException("IMOVEL_EM_ANALISE", "O imóvel está em análise e não pode ser editado agora.");
        }
        boolean mudancaEstrutural = !Objects.equals(i.getTipo().getId(), req.tipoId())
                || !Objects.equals(i.getBairro().getId(), req.bairroId())
                || !Objects.equals(i.getCep(), Textos.somenteDigitos(req.cep()))
                || !Objects.equals(i.getLogradouro(), req.logradouro().trim())
                || !Objects.equals(i.getNumero(), req.numero())
                || i.isVenda() != req.venda() || i.isAluguel() != req.aluguel();
        boolean voltaParaAnalise = mudancaEstrutural && i.getStatusAprovacao() == StatusAprovacao.APROVADO;
        if (voltaParaAnalise && negociacaoConsulta.existeEmAndamento(id)) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Não é possível mudar tipo, endereço ou finalidades com negociação em andamento.");
        }
        validarRemocaoDeFinalidade(i, Finalidade.VENDA, req.venda());
        validarRemocaoDeFinalidade(i, Finalidade.ALUGUEL, req.aluguel());
        boolean trocaCorretor = u.proprietario() && req.corretorId() != null
                && !Objects.equals(req.corretorId(), i.corretorId());
        if (trocaCorretor && negociacaoConsulta.existeEmAndamento(id)) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Não é possível trocar o corretor com negociação em andamento.");
        }
        aplicar(i, req);
        if (trocaCorretor) {
            Long anterior = i.corretorId();
            i.setCorretor(corretorService.obterAtivo(req.corretorId()));
            avisarCorretor(req.corretorId(), i);
            Map<String, Object> dados = new HashMap<>();
            dados.put("de", anterior);
            dados.put("para", req.corretorId());
            auditoria.registrar(u.id(), "CORRETOR_IMOVEL_ALTERADO", "imovel", id, dados);
        }
        if (!req.venda()) {
            i.setDispVenda(null);
        }
        if (!req.aluguel()) {
            i.setDispAluguel(null);
        }
        if (voltaParaAnalise) {
            i.mudarAprovacao(StatusAprovacao.PENDENTE);
            eventos.publishEvent(new ImovelEventos.ImovelSaiuDePublicacao(id, u.id(), "Imóvel voltou para análise", null));
            auditoria.registrar(u.id(), "IMOVEL_VOLTOU_PARA_ANALISE", "imovel", id, null);
        }
        return mapper.detalhe(i, true, true);
    }

    private void validarRemocaoDeFinalidade(Imovel i, Finalidade f, boolean continuaOferecendo) {
        if (i.oferece(f) && !continuaOferecendo && i.disponibilidade(f) == StatusDisponibilidade.EM_NEGOCIACAO) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Não é possível remover a finalidade " + f + " com negociação em andamento.");
        }
    }

    private void aplicar(Imovel i, ImovelRequest req) {
        TipoImovel tipo = catalogo.tipo(req.tipoId());
        Bairro bairro = catalogo.bairro(req.bairroId());
        if (req.areaTotal() != null && req.areaConstruida() != null && !tipo.terreno()
                && req.areaConstruida().compareTo(req.areaTotal()) > 0) {
            throw new RegraNegocioException("VALIDACAO", "A área construída não pode ser maior que a área total.");
        }
        i.setTipo(tipo);
        i.setBairro(bairro);
        i.setTitulo(req.titulo().trim());
        i.setDescricao(req.descricao());
        i.setVenda(req.venda());
        i.setAluguel(req.aluguel());
        i.setPrecoVenda(req.venda() ? req.precoVenda() : null);
        i.setValorAluguel(req.aluguel() ? req.valorAluguel() : null);
        i.setCondominio(req.condominio());
        i.setIptu(req.iptu());
        i.setCep(Textos.somenteDigitos(req.cep()));
        i.setLogradouro(req.logradouro().trim());
        i.setNumero(req.numero());
        i.setComplemento(req.complemento());
        i.setLatitude(req.latitude());
        i.setLongitude(req.longitude());
        i.setAreaTotal(req.areaTotal());
        i.setAreaConstruida(req.areaConstruida());
        i.setQuartos(req.quartos());
        i.setSuites(req.suites());
        i.setBanheiros(req.banheiros());
        i.setVagas(req.vagas());
        i.setCaracteristicas(new HashSet<>(catalogo.caracteristicas(req.caracteristicas())));
    }

    /** RASCUNHO, REJEITADO ou RETIRADO → PENDENTE. Exige campos obrigatórios e ≥ 1 imagem. */
    @Transactional
    public ImovelDetalheResponse submeter(UsuarioLogado u, Long id) {
        Imovel i = obterGerenciavel(u, id);
        if (!acesso.dono(u, i) && !acesso.corretorVinculado(u, i)) {
            throw new AcessoNegadoException("Só o proprietário ou o corretor responsável enviam para aprovação.");
        }
        if (i.getImagens().isEmpty()) {
            throw new RegraNegocioException("IMAGEM_OBRIGATORIA", "O imóvel precisa de pelo menos 1 imagem.");
        }
        if (i.corretorId() == null) {
            throw new RegraNegocioException("CORRETOR_OBRIGATORIO",
                    "Escolha o corretor responsável antes de enviar para aprovação.");
        }
        i.mudarAprovacao(StatusAprovacao.PENDENTE);
        i.setMotivoRejeicao(null);
        auditoria.registrar(u.id(), "IMOVEL_ENVIADO_APROVACAO", "imovel", id, null);
        if (!acesso.corretorVinculado(u, i)) {
            eventos.publishEvent(new NotificacaoEvento(i.corretorId(), "ANUNCIO_PENDENTE", "Imóvel aguardando sua aprovação",
                    "O imóvel \"" + i.getTitulo() + "\" foi enviado para você aprovar.", "imovel", id));
        }
        return mapper.detalhe(i, true, true);
    }

    /** PENDENTE → APROVADO (admin). Exige proprietário VERIFICADO e ≥ 1 imagem (RN07). */
    @Transactional
    public ImovelDetalheResponse aprovar(Long adminId, Long id) {
        Imovel i = obter(id);
        if (!i.getProprietario().verificado()) {
            throw new RegraNegocioException("PROPRIETARIO_NAO_VERIFICADO",
                    "O proprietário precisa estar verificado para o imóvel ser aprovado.");
        }
        if (i.getImagens().isEmpty()) {
            throw new RegraNegocioException("IMAGEM_OBRIGATORIA", "O imóvel precisa de pelo menos 1 imagem.");
        }
        publicar(i);
        auditoria.registrar(adminId, "ANUNCIO_APROVADO", "imovel", id, null);
        notificarGestores(i, "ANUNCIO_APROVADO", "Anúncio aprovado", "O imóvel \"" + i.getTitulo() + "\" foi publicado.");
        return mapper.detalhe(i, true, true);
    }

    /** O corretor responsável aprova. Ele conhece o proprietário, então não depende da verificação do admin. */
    @Transactional
    public ImovelDetalheResponse aprovarPeloCorretor(UsuarioLogado u, Long id) {
        Imovel i = analisavelPeloCorretor(u, id);
        if (i.getImagens().isEmpty()) {
            throw new RegraNegocioException("IMAGEM_OBRIGATORIA", "O imóvel precisa de pelo menos 1 imagem.");
        }
        publicar(i);
        auditoria.registrar(u.id(), "ANUNCIO_APROVADO", "imovel", id, null);
        eventos.publishEvent(new NotificacaoEvento(i.proprietarioId(), "ANUNCIO_APROVADO", "Anúncio aprovado",
                "O imóvel \"" + i.getTitulo() + "\" foi publicado.", "imovel", id));
        return mapper.detalhe(i, true, true);
    }

    @Transactional
    public ImovelDetalheResponse rejeitarPeloCorretor(UsuarioLogado u, Long id, String motivo) {
        Imovel i = analisavelPeloCorretor(u, id);
        i.mudarAprovacao(StatusAprovacao.REJEITADO);
        i.setMotivoRejeicao(motivo);
        auditoria.registrar(u.id(), "ANUNCIO_REJEITADO", "imovel", id, Map.of("motivo", motivo));
        eventos.publishEvent(new NotificacaoEvento(i.proprietarioId(), "ANUNCIO_REJEITADO", "Anúncio rejeitado",
                "O imóvel \"" + i.getTitulo() + "\" foi rejeitado: " + motivo, "imovel", id));
        return mapper.detalhe(i, true, true);
    }

    private Imovel analisavelPeloCorretor(UsuarioLogado u, Long id) {
        Imovel i = obter(id);
        if (!acesso.corretorVinculado(u, i)) {
            throw new AcessoNegadoException("Só o corretor responsável aprova este imóvel.");
        }
        if (i.getStatusAprovacao() != StatusAprovacao.PENDENTE) {
            throw new RegraNegocioException("IMOVEL_NAO_PENDENTE", "Este imóvel não está aguardando aprovação.");
        }
        return i;
    }

    private void publicar(Imovel i) {
        i.mudarAprovacao(StatusAprovacao.APROVADO);
        i.setPublicadoEm(Instant.now());
        i.setMotivoRejeicao(null);
        if (i.isVenda() && i.getDispVenda() == null) {
            i.setDispVenda(StatusDisponibilidade.DISPONIVEL);
        }
        if (i.isAluguel() && i.getDispAluguel() == null) {
            i.setDispAluguel(StatusDisponibilidade.DISPONIVEL);
        }
    }

    @Transactional
    public ImovelDetalheResponse rejeitar(Long adminId, Long id, String motivo) {
        Imovel i = obter(id);
        i.mudarAprovacao(StatusAprovacao.REJEITADO);
        i.setMotivoRejeicao(motivo);
        auditoria.registrar(adminId, "ANUNCIO_REJEITADO", "imovel", id, Map.of("motivo", motivo));
        notificarGestores(i, "ANUNCIO_REJEITADO", "Anúncio rejeitado",
                "O imóvel \"" + i.getTitulo() + "\" foi rejeitado: " + motivo);
        return mapper.detalhe(i, true, true);
    }

    /** APROVADO → RETIRADO. Bloqueado com negociação em andamento (RN21). */
    @Transactional
    public ImovelDetalheResponse retirar(UsuarioLogado u, Long id) {
        Imovel i = obterGerenciavel(u, id);
        if (negociacaoConsulta.existeEmAndamento(id)) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Imóvel com negociação em andamento não pode ser retirado de publicação.");
        }
        i.mudarAprovacao(StatusAprovacao.RETIRADO);
        eventos.publishEvent(new ImovelEventos.ImovelSaiuDePublicacao(id, u.id(), "Anúncio retirado de publicação", null));
        auditoria.registrar(u.id(), "ANUNCIO_RETIRADO", "imovel", id, null);
        return mapper.detalhe(i, true, true);
    }

    /**
     * Mudanças manuais:
     * - DISPONIVEL ↔ INDISPONIVEL (proprietário, corretor vinculado, admin);
     * - ALUGADO → DISPONIVEL ao fim da locação (corretor vinculado, admin);
     * - negócio fora da plataforma (corretor vinculado, admin, com motivo): DISPONIVEL ou INDISPONIVEL
     *   → EM_NEGOCIACAO, EM_NEGOCIACAO → DISPONIVEL e qualquer um desses → VENDIDO/ALUGADO.
     *   Com negociação em andamento na plataforma, o fechamento é feito por ela.
     */
    @Transactional
    public ImovelDetalheResponse mudarDisponibilidade(UsuarioLogado u, Long id, DisponibilidadeRequest req) {
        Imovel i = obterGerenciavel(u, id);
        StatusDisponibilidade atual = i.disponibilidade(req.finalidade());
        StatusDisponibilidade destino = req.status();
        boolean pausa = atual == StatusDisponibilidade.DISPONIVEL && destino == StatusDisponibilidade.INDISPONIVEL;
        boolean volta = atual == StatusDisponibilidade.INDISPONIVEL && destino == StatusDisponibilidade.DISPONIVEL;
        boolean fimLocacao = atual == StatusDisponibilidade.ALUGADO && destino == StatusDisponibilidade.DISPONIVEL;
        boolean livre = atual == StatusDisponibilidade.DISPONIVEL || atual == StatusDisponibilidade.INDISPONIVEL;
        boolean fechado = destino == (req.finalidade() == Finalidade.VENDA ? StatusDisponibilidade.VENDIDO : StatusDisponibilidade.ALUGADO);
        boolean negociandoFora = livre && destino == StatusDisponibilidade.EM_NEGOCIACAO;
        boolean fimNegociacaoFora = atual == StatusDisponibilidade.EM_NEGOCIACAO && destino == StatusDisponibilidade.DISPONIVEL;
        boolean fechadoFora = (livre || atual == StatusDisponibilidade.EM_NEGOCIACAO) && fechado;
        boolean manual = negociandoFora || fimNegociacaoFora || fechadoFora;
        if (!pausa && !volta && !fimLocacao && !manual) {
            throw new TransicaoInvalidaException(atual == null ? StatusDisponibilidade.INDISPONIVEL : atual, destino);
        }
        boolean equipe = u.admin() || acesso.corretorVinculado(u, i);
        if (fimLocacao && !equipe) {
            throw new AcessoNegadoException("Só o corretor responsável ou o admin registram o fim da locação.");
        }
        if (manual) {
            if (!equipe) {
                throw new AcessoNegadoException("Só o corretor responsável ou o admin marcam o imóvel como vendido, alugado ou em negociação.");
            }
            if (req.motivo() == null || req.motivo().isBlank()) {
                throw new RegraNegocioException("MOTIVO_OBRIGATORIO", "Informe o motivo da alteração.");
            }
            if ((fimNegociacaoFora || fechadoFora) && negociacaoConsulta.existeEmAndamento(id)) {
                throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                        "Este imóvel tem negociação em andamento na plataforma: conclua ou cancele por ela.");
            }
            i.marcarDisponibilidadeManual(req.finalidade(), destino);
            if (fechadoFora) {
                // Venda fecha as duas finalidades (o aluguel fica INDISPONIVEL); locação, só o aluguel.
                Finalidade afetada = destino == StatusDisponibilidade.VENDIDO ? null : req.finalidade();
                eventos.publishEvent(new ImovelEventos.ImovelSaiuDePublicacao(id, u.id(), req.motivo().trim(), afetada));
            }
        } else {
            i.mudarDisponibilidade(req.finalidade(), destino);
        }
        Map<String, Object> dados = new HashMap<>();
        dados.put("finalidade", req.finalidade());
        dados.put("de", atual);
        dados.put("para", destino);
        if (req.motivo() != null) {
            dados.put("motivo", req.motivo());
        }
        auditoria.registrar(u.id(), "DISPONIBILIDADE_ALTERADA", "imovel", id, dados);
        return mapper.detalhe(i, true, true);
    }

    @Transactional
    public ImovelDetalheResponse definirCorretor(Long adminId, Long id, Long corretorId) {
        Imovel i = obter(id);
        Long anterior = i.corretorId();
        if (corretorId == null) {
            i.setCorretor(null);
        } else {
            Corretor c = corretorService.obterAtivo(corretorId);
            i.setCorretor(c);
            avisarCorretor(corretorId, i);
        }
        Map<String, Object> dados = new HashMap<>();
        dados.put("de", anterior);
        dados.put("para", corretorId);
        auditoria.registrar(adminId, "CORRETOR_IMOVEL_ALTERADO", "imovel", id, dados);
        return mapper.detalhe(i, true, true);
    }

    private void avisarCorretor(Long corretorId, Imovel i) {
        eventos.publishEvent(new NotificacaoEvento(corretorId, "IMOVEL_ATRIBUIDO", "Novo imóvel sob sua responsabilidade",
                "Você é o corretor responsável por \"" + i.getTitulo() + "\".", "imovel", i.getId()));
    }

    /** Só o admin troca o proprietário (RN04). */
    @Transactional
    public ImovelDetalheResponse trocarProprietario(Long adminId, Long id, Long proprietarioId) {
        Imovel i = obter(id);
        if (negociacaoConsulta.existeEmAndamento(id)) {
            throw new RegraNegocioException("NEGOCIACAO_EM_ANDAMENTO",
                    "Não é possível trocar o proprietário com negociação em andamento.");
        }
        Proprietario novo = proprietarioService.buscar(proprietarioId)
                .orElseThrow(() -> new RegraNegocioException("PROPRIETARIO_INVALIDO", "Proprietário não encontrado."));
        Long anterior = i.proprietarioId();
        i.setProprietario(novo);
        auditoria.registrar(adminId, "PROPRIETARIO_IMOVEL_ALTERADO", "imovel", id,
                Map.of("de", anterior, "para", proprietarioId));
        return mapper.detalhe(i, true, true);
    }

    /**
     * Imóveis publicados com a finalidade disponível e, se informadas, nas cidades dadas.
     * Base da compatibilidade (seção 6.2, passo 2).
     */
    @Transactional(readOnly = true)
    public List<Imovel> publicadosPara(Finalidade finalidade, Set<Long> cidadeIds) {
        FiltroBusca filtro = new FiltroBusca(finalidade, null, null, null, null, null, null, null, null, null, null,
                null, null, null, null);
        Specification<Imovel> spec = ImovelSpecifications.busca(filtro);
        if (cidadeIds != null && !cidadeIds.isEmpty()) {
            spec = spec.and((root, q, cb) -> root.get("bairro").get("cidade").get("id").in(cidadeIds));
        }
        return repository.findAll(spec);
    }

    @Transactional(readOnly = true)
    public Imovel obter(Long id) {
        return repository.buscarCompleto(id).orElseThrow(() -> new NaoEncontradoException("Imóvel não encontrado."));
    }

    @Transactional
    public Imovel obterParaAtualizar(Long id) {
        return repository.buscarParaAtualizar(id).orElseThrow(() -> new NaoEncontradoException("Imóvel não encontrado."));
    }

    @Transactional(readOnly = true)
    public Imovel obterGerenciavel(UsuarioLogado u, Long id) {
        Imovel i = obter(id);
        acesso.exigirGestao(u, i);
        return i;
    }

    public void notificarGestores(Imovel i, String tipo, String titulo, String conteudo) {
        List<Long> destinos = new ArrayList<>();
        destinos.add(i.proprietarioId());
        if (i.corretorId() != null) {
            destinos.add(i.corretorId());
        }
        destinos.forEach(d -> eventos.publishEvent(new NotificacaoEvento(d, tipo, titulo, conteudo, "imovel", i.getId())));
    }

    /** Campos de ordenação permitidos: publicadoEm, preco (da finalidade), areaTotal. */
    private static Pageable ordenacaoBusca(Pageable pageable, Finalidade finalidade) {
        List<Sort.Order> ordens = new ArrayList<>();
        for (Sort.Order o : pageable.getSort()) {
            switch (o.getProperty()) {
                case "publicadoEm", "areaTotal" -> ordens.add(o);
                case "preco" -> ordens.add(new Sort.Order(o.getDirection(),
                        finalidade == Finalidade.ALUGUEL ? "valorAluguel" : "precoVenda"));
                default -> throw new RegraNegocioException("VALIDACAO",
                        "Ordenação permitida: publicadoEm, preco, areaTotal.");
            }
        }
        if (ordens.isEmpty()) {
            ordens.add(Sort.Order.desc("publicadoEm"));
        }
        ordens.add(Sort.Order.desc("id"));
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(ordens));
    }
}
