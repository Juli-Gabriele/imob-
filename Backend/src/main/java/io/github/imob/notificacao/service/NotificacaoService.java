package io.github.imob.notificacao.service;

import io.github.imob.notificacao.dto.NotificacaoResponse;
import io.github.imob.notificacao.event.NotificacaoEvento;
import io.github.imob.notificacao.model.Notificacao;
import io.github.imob.notificacao.repository.NotificacaoRepository;
import io.github.imob.shared.exception.NaoEncontradoException;
import io.github.imob.shared.web.PageResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Duration;
import java.time.Instant;

/**
 * Grava notificações a partir dos eventos de domínio, só depois do commit: uma falha
 * aqui nunca desfaz a operação principal, e nada é gerado em rollback (seção 4.10).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificacaoService {

    private static final Duration RETENCAO = Duration.ofDays(180);

    private final NotificacaoRepository repository;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void aoOcorrer(NotificacaoEvento evento) {
        if (evento.destinatarioId() == null) {
            return;
        }
        try {
            repository.save(new Notificacao(evento));
        } catch (RuntimeException e) {
            log.error("Falha ao gravar notificação {} para {}", evento.tipo(), evento.destinatarioId(), e);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificacaoResponse> listar(Long usuarioId, boolean somenteNaoLidas, Pageable pageable) {
        var pagina = somenteNaoLidas
                ? repository.findByUsuarioIdAndLidaEmIsNull(usuarioId, pageable)
                : repository.findByUsuarioId(usuarioId, pageable);
        return PageResponse.of(pagina, NotificacaoResponse::de);
    }

    @Transactional(readOnly = true)
    public long naoLidas(Long usuarioId) {
        return repository.countByUsuarioIdAndLidaEmIsNull(usuarioId);
    }

    @Transactional
    public void marcarLida(Long usuarioId, Long id) {
        Notificacao n = repository.findByIdAndUsuarioId(id, usuarioId).orElseThrow(NaoEncontradoException::new);
        if (n.getLidaEm() == null) {
            n.setLidaEm(Instant.now());
        }
    }

    @Transactional
    public void marcarTodasLidas(Long usuarioId) {
        repository.marcarTodasComoLidas(usuarioId, Instant.now());
    }

    /** Job diário: apaga notificações com mais de 180 dias. */
    @Scheduled(cron = "0 30 3 * * *", zone = "America/Sao_Paulo")
    @Transactional
    public void limparAntigas() {
        int apagadas = repository.apagarAntigas(Instant.now().minus(RETENCAO));
        if (apagadas > 0) {
            log.info("{} notificações antigas apagadas", apagadas);
        }
    }
}
