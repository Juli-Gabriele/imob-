package io.github.imob.visita.service;

import io.github.imob.atendimento.model.Atendimento;
import io.github.imob.atendimento.service.AtendimentoService;
import io.github.imob.catalogo.service.ParametroService;
import io.github.imob.cliente.service.ClienteService;
import io.github.imob.imovel.event.ImovelEventos;
import io.github.imob.imovel.model.Finalidade;
import io.github.imob.imovel.model.Imovel;
import io.github.imob.imovel.service.ImovelAcesso;
import io.github.imob.imovel.service.ImovelService;
import io.github.imob.negociacao.event.NegociacaoEventos;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.shared.config.Fusos;
import io.github.imob.shared.exception.AcessoNegadoException;
import io.github.imob.shared.exception.ConflitoException;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.exception.RegraNegocioException;
import io.github.imob.shared.security.UsuarioLogado;
import io.github.imob.shared.web.PageResponse;
import io.github.imob.usuario.service.DadosPessoaisExportador;
import io.github.imob.visita.dto.VisitaDtos.CancelarRequest;
import io.github.imob.visita.dto.VisitaDtos.HorarioLivre;
import io.github.imob.visita.dto.VisitaDtos.ReagendarRequest;
import io.github.imob.visita.dto.VisitaDtos.ResultadoRequest;
import io.github.imob.visita.dto.VisitaDtos.SolicitarVisitaRequest;
import io.github.imob.visita.dto.VisitaDtos.VisitaResponse;
import io.github.imob.visita.model.StatusVisita;
import io.github.imob.visita.model.Visita;
import io.github.imob.visita.repository.VisitaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VisitaService implements DadosPessoaisExportador {

    private static final Duration PASSO_HORARIOS = Duration.ofMinutes(30);

    private final VisitaRepository repository;
    private final ClienteService clienteService;
    private final ImovelService imovelService;
    private final ImovelAcesso imovelAcesso;
    private final AtendimentoService atendimentoService;
    private final ParametroService parametros;
    private final ApplicationEventPublisher eventos;

    @Transactional
    public VisitaResponse solicitar(UsuarioLogado u, SolicitarVisitaRequest req) {
        Imovel imovel = imovelService.obter(req.propertyId());
        Long clienteId = clienteDaSolicitacao(u, req.clientId(), imovel);
        Finalidade finalidade = finalidade(imovel, req.finalidade());
        if (!imovel.disponivelPara(finalidade)) {
            throw new RegraNegocioException("IMOVEL_INDISPONIVEL", "O imóvel não está disponível para " + finalidade + ".");
        }
        if (imovel.proprietarioId().equals(clienteId)) {
            throw new RegraNegocioException("IMOVEL_PROPRIO", "Não é possível visitar um imóvel do qual é proprietário.");
        }
        if (repository.existsByClienteIdAndImovelIdAndStatusIn(clienteId, imovel.getId(), StatusVisita.ATIVAS)) {
            throw new ConflitoException("VISITA_EM_ANDAMENTO", "Já existe uma visita ativa para este imóvel.");
        }
        Instant inicio = req.inicio().toInstant();
        int duracao = parametros.inteiro(ParametroService.VISITA_DURACAO_MIN);
        validarHorario(inicio, duracao);

        Atendimento atendimento = atendimentoService.garantir(clienteId, imovel.corretorId(), Atendimento.Origem.VISITA);
        Visita v = new Visita();
        v.setCliente(clienteService.obter(clienteId));
        v.setImovel(imovel);
        v.setCorretor(atendimento.getCorretor());
        v.setFinalidade(finalidade);
        v.setInicioSolicitado(inicio);
        v.setDuracaoMin(duracao);
        v.setObservacoes(req.observacoes());
        repository.save(v);
        // Quem confirma a visita é o proprietário; o corretor só fica sabendo.
        notificar(v, imovel.proprietarioId(), "VISITA_SOLICITADA", "Nova solicitação de visita no seu imóvel");
        if (v.corretorId() != null && !v.corretorId().equals(u.id())) {
            notificar(v, v.corretorId(), "VISITA_SOLICITADA", "Nova solicitação de visita");
        }
        return resposta(v);
    }

    private Long clienteDaSolicitacao(UsuarioLogado u, Long clientId, Imovel imovel) {
        if (u.corretor()) {
            if (clientId == null) {
                throw new RegraNegocioException("VALIDACAO", "Informe o cliente da visita (clientId).");
            }
            atendimentoService.exigirVinculo(u.id(), clientId);
            if (!imovelAcesso.corretorVinculado(u, imovel)) {
                throw new AcessoNegadoException("O corretor solicita visitas só para os imóveis dos quais é responsável.");
            }
            return clientId;
        }
        if (!u.cliente()) {
            throw new AcessoNegadoException("Só cliente ou corretor solicitam visitas.");
        }
        return u.id();
    }

    private static Finalidade finalidade(Imovel i, Finalidade pedida) {
        if (pedida != null) {
            return pedida;
        }
        if (i.isVenda() && i.isAluguel()) {
            throw new RegraNegocioException("VALIDACAO", "Informe a finalidade da visita: VENDA ou ALUGUEL.");
        }
        return i.isVenda() ? Finalidade.VENDA : Finalidade.ALUGUEL;
    }

    /**
     * SOLICITADA → CONFIRMADA (corretor vinculado ou admin) ou REAGENDAMENTO_SOLICITADO → CONFIRMADA
     * (a outra parte). Checa conflito com lock pessimista nas visitas do imóvel (RN13, RN26).
     */
    @Transactional
    public VisitaResponse confirmar(UsuarioLogado u, Long id) {
        Visita v = buscar(id);
        if (v.getStatus() == StatusVisita.REAGENDAMENTO_SOLICITADO) {
            exigirOutraParte(u, v);
        } else if (!(u.admin() || imovelAcesso.dono(u, v.getImovel()))) {
            // Quem aceita a visita é o proprietário do imóvel.
            throw new NaoEncontradoException("Visita não encontrada.");
        }
        if (v.getCorretor() == null) {
            if (v.getImovel().getCorretor() == null) {
                throw new RegraNegocioException("SEM_CORRETOR",
                        "Defina o corretor responsável do imóvel antes de confirmar a visita.");
            }
            v.setCorretor(v.getImovel().getCorretor());
        }
        Instant inicio = v.getInicioSolicitado();
        if (!inicio.isAfter(Instant.now())) {
            throw new RegraNegocioException("HORARIO_PASSADO", "O horário da visita já passou.");
        }
        verificarConflito(v, inicio);
        v.mudar(StatusVisita.CONFIRMADA);
        v.setInicioConfirmado(inicio);
        v.setReagendamentoPor(null);
        for (Long destino : new LinkedHashSet<>(Arrays.asList(v.clienteId(), v.corretorId(),
                v.getImovel().proprietarioId()))) {
            if (destino != null && !destino.equals(u.id())) {
                notificar(v, destino, "VISITA_CONFIRMADA", "Visita confirmada");
            }
        }
        return resposta(v);
    }

    private void verificarConflito(Visita v, Instant inicio) {
        Instant fim = inicio.plus(Duration.ofMinutes(v.getDuracaoMin()));
        Duration intervalo = Duration.ofMinutes(parametros.inteiro(ParametroService.VISITA_INTERVALO_CORRETOR_MIN));
        Duration janela = Duration.ofHours(24);
        List<Visita> doImovel = repository.confirmadasDoImovelParaAtualizar(v.getImovel().getId(),
                inicio.minus(janela), fim.plus(janela));
        for (Visita outra : doImovel) {
            if (!outra.getId().equals(v.getId()) && sobrepoe(inicio, fim, outra, Duration.ZERO)) {
                throw new ConflitoException("HORARIO_INDISPONIVEL", "Já existe visita confirmada neste horário no imóvel.");
            }
        }
        for (Visita outra : repository.confirmadasDoCorretor(v.corretorId(), inicio.minus(janela), fim.plus(janela))) {
            if (!outra.getId().equals(v.getId()) && sobrepoe(inicio, fim, outra, intervalo)) {
                throw new ConflitoException("HORARIO_INDISPONIVEL",
                        "O corretor já tem visita neste horário (intervalo mínimo de " + intervalo.toMinutes() + " min).");
            }
        }
    }

    /** Intervalos [início, início + duração) conflitam se se sobrepõem (com folga opcional). */
    static boolean sobrepoe(Instant inicio, Instant fim, Visita outra, Duration folga) {
        Instant outraInicio = outra.getInicioConfirmado();
        Instant outraFim = outraInicio.plus(Duration.ofMinutes(outra.getDuracaoMin()));
        return inicio.isBefore(outraFim.plus(folga)) && outraInicio.isBefore(fim.plus(folga));
    }

    @Transactional
    public VisitaResponse reagendar(UsuarioLogado u, Long id, ReagendarRequest req) {
        Visita v = buscar(id);
        boolean cliente = u.id().equals(v.clienteId());
        boolean proprietario = imovelAcesso.dono(u, v.getImovel());
        if (!cliente && !proprietario) {
            throw new NaoEncontradoException("Visita não encontrada.");
        }
        Instant novo = req.inicio().toInstant();
        validarHorario(novo, v.getDuracaoMin());
        v.mudar(StatusVisita.REAGENDAMENTO_SOLICITADO);
        v.setInicioSolicitado(novo);
        v.setReagendamentoPor(u.id());
        Long outro = cliente ? v.getImovel().proprietarioId() : v.clienteId();
        notificar(v, outro, "VISITA_REAGENDAMENTO", "Novo horário proposto para a visita");
        if (v.corretorId() != null) {
            notificar(v, v.corretorId(), "VISITA_REAGENDAMENTO", "Novo horário proposto para a visita");
        }
        return resposta(v);
    }

    @Transactional
    public VisitaResponse cancelar(UsuarioLogado u, Long id, CancelarRequest req) {
        Visita v = buscar(id);
        boolean permitido = u.admin() || u.id().equals(v.clienteId())
                || imovelAcesso.corretorVinculado(u, v.getImovel()) || u.id().equals(v.corretorId())
                || imovelAcesso.dono(u, v.getImovel());
        if (!permitido) {
            throw new NaoEncontradoException("Visita não encontrada.");
        }
        boolean eraConfirmada = v.getStatus() == StatusVisita.CONFIRMADA;
        v.mudar(StatusVisita.CANCELADA);
        v.setMotivoCancelamento(req.motivo());
        for (Long destino : new LinkedHashSet<>(Arrays.asList(v.clienteId(), v.corretorId(),
                eraConfirmada ? v.getImovel().proprietarioId() : null))) {
            if (destino != null && !destino.equals(u.id())) {
                notificar(v, destino, "VISITA_CANCELADA", "Visita cancelada");
            }
        }
        return resposta(v);
    }

    /** Só após o horário, pelo corretor vinculado ou admin: CONCLUIDA (resultado) ou NAO_REALIZADA (motivo). */
    @Transactional
    public VisitaResponse resultado(UsuarioLogado u, Long id, ResultadoRequest req) {
        Visita v = buscar(id);
        if (!(u.admin() || u.id().equals(v.corretorId()) || imovelAcesso.corretorVinculado(u, v.getImovel()))) {
            throw new NaoEncontradoException("Visita não encontrada.");
        }
        if (v.getStatus() == StatusVisita.CONFIRMADA && v.getInicioConfirmado().isAfter(Instant.now())) {
            throw new RegraNegocioException("ANTES_DO_HORARIO", "O resultado só pode ser registrado após o horário da visita.");
        }
        v.mudar(req.realizada() ? StatusVisita.CONCLUIDA : StatusVisita.NAO_REALIZADA);
        v.setResultado(req.resultado());
        return resposta(v);
    }

    @Transactional(readOnly = true)
    public PageResponse<VisitaResponse> listar(UsuarioLogado u, Long imovelId, StatusVisita status, OffsetDateTime desde,
                                               OffsetDateTime ate, boolean pendentes, Pageable pageable) {
        // Corretor: as do seu atendimento ou imóvel. Cliente e/ou proprietário: as em que é parte.
        Long corretorId = !u.admin() && u.corretor() ? u.id() : null;
        Long parteId = !u.admin() && !u.corretor() ? u.id() : null;
        return PageResponse.of(repository.buscar(parteId, corretorId, imovelId, status,
                desde == null ? null : desde.toInstant(), ate == null ? null : ate.toInstant(), pendentes,
                Instant.now(), pageable), this::resposta);
    }

    @Transactional(readOnly = true)
    public VisitaResponse detalhe(UsuarioLogado u, Long id) {
        Visita v = buscar(id);
        boolean permitido = u.admin() || u.id().equals(v.clienteId()) || u.id().equals(v.corretorId())
                || imovelAcesso.podeGerenciar(u, v.getImovel());
        if (!permitido) {
            throw new NaoEncontradoException("Visita não encontrada.");
        }
        return resposta(v);
    }

    /** Horários livres de um dia, respeitando expediente, antecedência e conflitos. */
    @Transactional(readOnly = true)
    public List<HorarioLivre> horariosLivres(Long imovelId, LocalDate dia) {
        Imovel imovel = imovelService.obter(imovelId);
        if (!imovel.publicado()) {
            throw new NaoEncontradoException("Imóvel não encontrado.");
        }
        int duracao = parametros.inteiro(ParametroService.VISITA_DURACAO_MIN);
        Duration d = Duration.ofMinutes(duracao);
        Duration intervalo = Duration.ofMinutes(parametros.inteiro(ParametroService.VISITA_INTERVALO_CORRETOR_MIN));
        if (!diasPermitidos().contains(dia.getDayOfWeek().getValue())) {
            return List.of();
        }
        ZonedDateTime inicioDoDia = dia.atStartOfDay(Fusos.NEGOCIO);
        ZonedDateTime abertura = inicioDoDia.plusHours(parametros.inteiro(ParametroService.VISITA_HORA_INICIO));
        ZonedDateTime fechamento = inicioDoDia.plusHours(parametros.inteiro(ParametroService.VISITA_HORA_FIM));
        Instant desde = abertura.toInstant().minus(Duration.ofDays(1));
        Instant ate = fechamento.toInstant().plus(Duration.ofDays(1));
        List<Visita> ocupadas = repository.confirmadasDoImovel(imovelId, desde, ate);
        List<Visita> doCorretor = imovel.corretorId() == null ? List.of()
                : repository.confirmadasDoCorretor(imovel.corretorId(), desde, ate);
        List<HorarioLivre> livres = new ArrayList<>();
        for (ZonedDateTime t = abertura; !t.plus(d).isAfter(fechamento); t = t.plus(PASSO_HORARIOS)) {
            Instant inicio = t.toInstant();
            Instant fim = inicio.plus(d);
            if (!antecedenciaOk(inicio)) {
                continue;
            }
            boolean livre = ocupadas.stream().noneMatch(o -> sobrepoe(inicio, fim, o, Duration.ZERO))
                    && doCorretor.stream().noneMatch(o -> sobrepoe(inicio, fim, o, intervalo));
            if (livre) {
                livres.add(new HorarioLivre(Fusos.local(inicio), Fusos.local(fim)));
            }
        }
        return livres;
    }

    /** Imóvel retirado (ou finalidade fechada fora da plataforma): cancela visitas futuras. */
    @EventListener
    @Transactional
    public void aoSairDePublicacao(ImovelEventos.ImovelSaiuDePublicacao e) {
        cancelarFuturas(e.imovelId(), e.finalidade(), e.motivo());
    }

    /** Negociação concluída: cancela visitas futuras daquela finalidade. */
    @EventListener
    @Transactional
    public void aoConcluirNegociacao(NegociacaoEventos.Concluida e) {
        cancelarFuturas(e.imovelId(), e.finalidade(), "Imóvel negociado");
    }

    private void cancelarFuturas(Long imovelId, Finalidade finalidade, String motivo) {
        for (Visita v : repository.futurasAtivas(imovelId, StatusVisita.ATIVAS, Instant.now(), finalidade)) {
            v.mudar(StatusVisita.CANCELADA);
            v.setMotivoCancelamento(motivo);
            notificar(v, v.clienteId(), "VISITA_CANCELADA", "Visita cancelada");
        }
    }

    /** Segunda a sábado, das 8h às 18h; antecedência mínima de 2 h e máxima de 60 dias (parâmetros). */
    private void validarHorario(Instant inicio, int duracaoMin) {
        if (!antecedenciaOk(inicio)) {
            throw new RegraNegocioException("HORARIO_FORA_DAS_REGRAS",
                    "A visita deve ser marcada com antecedência mínima de "
                            + parametros.inteiro(ParametroService.VISITA_ANTECEDENCIA_MIN_HORAS) + " h e máxima de "
                            + parametros.inteiro(ParametroService.VISITA_ANTECEDENCIA_MAX_DIAS) + " dias.");
        }
        ZonedDateTime local = inicio.atZone(Fusos.NEGOCIO);
        ZonedDateTime fim = local.plusMinutes(duracaoMin);
        int abre = parametros.inteiro(ParametroService.VISITA_HORA_INICIO);
        int fecha = parametros.inteiro(ParametroService.VISITA_HORA_FIM);
        boolean diaOk = diasPermitidos().contains(local.getDayOfWeek().getValue());
        boolean horaOk = local.getHour() >= abre && fim.toLocalDate().equals(local.toLocalDate())
                && (fim.getHour() < fecha || (fim.getHour() == fecha && fim.getMinute() == 0));
        if (!diaOk || !horaOk) {
            throw new RegraNegocioException("HORARIO_FORA_DAS_REGRAS",
                    "Visitas acontecem nos dias e horários de atendimento (" + abre + "h às " + fecha + "h).");
        }
    }

    private boolean antecedenciaOk(Instant inicio) {
        Instant agora = Instant.now();
        Instant minimo = agora.plus(Duration.ofHours(parametros.inteiro(ParametroService.VISITA_ANTECEDENCIA_MIN_HORAS)));
        Instant maximo = agora.plus(Duration.ofDays(parametros.inteiro(ParametroService.VISITA_ANTECEDENCIA_MAX_DIAS)));
        return !inicio.isBefore(minimo) && !inicio.isAfter(maximo);
    }

    private Set<Integer> diasPermitidos() {
        return Arrays.stream(parametros.texto(ParametroService.VISITA_DIAS_SEMANA).split(","))
                .map(String::trim).map(Integer::valueOf).collect(Collectors.toSet());
    }

    private void exigirOutraParte(UsuarioLogado u, Visita v) {
        Long quemPediu = v.getReagendamentoPor();
        boolean ehCliente = u.id().equals(v.clienteId());
        boolean ehProprietario = imovelAcesso.dono(u, v.getImovel());
        boolean outraParte = (ehCliente && !Objects.equals(quemPediu, u.id()))
                || (ehProprietario && Objects.equals(quemPediu, v.clienteId()))
                || u.admin();
        if (!outraParte) {
            throw new AcessoNegadoException("O novo horário deve ser confirmado pela outra parte.");
        }
    }

    private Visita buscar(Long id) {
        return repository.findById(id).orElseThrow(() -> new NaoEncontradoException("Visita não encontrada."));
    }

    private void notificar(Visita v, Long destino, String tipo, String titulo) {
        eventos.publishEvent(new NotificacaoEvento(destino, tipo, titulo,
                "Imóvel \"" + v.getImovel().getTitulo() + "\" em "
                        + Fusos.local(v.inicioEfetivo()).toLocalDateTime().toString().replace('T', ' ') + ".",
                "visita", v.getId()));
    }

    private VisitaResponse resposta(Visita v) {
        return new VisitaResponse(v.getId(), v.getImovel().getId(), v.getImovel().getTitulo(), v.clienteId(),
                v.getCliente().getNome(), v.corretorId(), v.getCorretor() == null ? null : v.getCorretor().getNome(),
                v.getFinalidade(), v.getStatus(), Fusos.local(v.getInicioSolicitado()), Fusos.local(v.getInicioConfirmado()),
                v.getDuracaoMin(), v.getReagendamentoPor(), v.getObservacoes(), v.getMotivoCancelamento(),
                v.getResultado(), v.getVersion());
    }

    @Override
    public String secao() {
        return "visitas";
    }

    @Override
    @Transactional(readOnly = true)
    public Object exportar(Long usuarioId) {
        return repository.findByClienteId(usuarioId).stream().map(v -> Map.of(
                "id", v.getId(), "imovelId", v.getImovel().getId(), "status", v.getStatus(),
                "inicio", v.inicioEfetivo().toString())).toList();
    }
}
