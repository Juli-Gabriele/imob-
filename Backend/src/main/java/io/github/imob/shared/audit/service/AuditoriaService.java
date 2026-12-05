package io.github.imob.shared.audit.service;

import io.github.imob.shared.audit.model.Auditoria;
import io.github.imob.shared.audit.repository.AuditoriaRepository;
import io.github.imob.shared.web.Requisicoes;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaRepository repository;
    private final JsonMapper jsonMapper;

    /** Grava na transação corrente: se a operação for desfeita, a auditoria também é. */
    @Transactional
    public void registrar(Long autorId, String acao, String entidade, Long entidadeId, Map<String, ?> dados) {
        repository.save(new Auditoria(autorId, acao, entidade, entidadeId, json(dados), Requisicoes.ipAtual()));
    }

    private String json(Map<String, ?> dados) {
        if (dados == null || dados.isEmpty()) {
            return null;
        }
        String texto = jsonMapper.writeValueAsString(dados);
        return texto.length() > 4000 ? texto.substring(0, 4000) : texto;
    }
}
