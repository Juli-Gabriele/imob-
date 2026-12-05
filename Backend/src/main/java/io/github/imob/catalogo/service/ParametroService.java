package io.github.imob.catalogo.service;

import io.github.imob.catalogo.model.ParametroSistema;
import io.github.imob.catalogo.repository.ParametroSistemaRepository;
import io.github.imob.shared.audit.service.AuditoriaService;
import io.github.imob.shared.exception.RegraNegocioException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Parâmetros do sistema com valores padrão (seção 4.7 e 4.8). Ficam em tabela para
 * o admin ajustar sem novo deploy.
 */
@Service
@RequiredArgsConstructor
public class ParametroService {

    public static final String VISITA_DURACAO_MIN = "visita.duracao_min";
    public static final String VISITA_HORA_INICIO = "visita.hora_inicio";
    public static final String VISITA_HORA_FIM = "visita.hora_fim";
    public static final String VISITA_DIAS_SEMANA = "visita.dias_semana";
    public static final String VISITA_ANTECEDENCIA_MIN_HORAS = "visita.antecedencia_min_horas";
    public static final String VISITA_ANTECEDENCIA_MAX_DIAS = "visita.antecedencia_max_dias";
    public static final String VISITA_INTERVALO_CORRETOR_MIN = "visita.intervalo_corretor_min";
    public static final String PROPOSTA_VALIDADE_PADRAO_DIAS = "proposta.validade_padrao_dias";

    /** Padrões usados se a linha não existir no banco. */
    private static final Map<String, String> PADROES = new LinkedHashMap<>();

    static {
        PADROES.put(VISITA_DURACAO_MIN, "60");
        PADROES.put(VISITA_HORA_INICIO, "8");
        PADROES.put(VISITA_HORA_FIM, "18");
        PADROES.put(VISITA_DIAS_SEMANA, "1,2,3,4,5,6");
        PADROES.put(VISITA_ANTECEDENCIA_MIN_HORAS, "2");
        PADROES.put(VISITA_ANTECEDENCIA_MAX_DIAS, "60");
        PADROES.put(VISITA_INTERVALO_CORRETOR_MIN, "30");
        PADROES.put(PROPOSTA_VALIDADE_PADRAO_DIAS, "7");
    }

    private final ParametroSistemaRepository repository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public int inteiro(String chave) {
        String valor = repository.findByChave(chave).map(ParametroSistema::getValor).orElse(PADROES.get(chave));
        return Integer.parseInt(valor.trim());
    }

    @Transactional(readOnly = true)
    public String texto(String chave) {
        return repository.findByChave(chave).map(ParametroSistema::getValor).orElse(PADROES.get(chave));
    }

    @Transactional(readOnly = true)
    public Map<String, String> todos() {
        Map<String, String> todos = new LinkedHashMap<>(PADROES);
        repository.findAllByOrderByChave().forEach(p -> todos.put(p.getChave(), p.getValor()));
        return todos;
    }

    @Transactional
    public Map<String, String> atualizar(Long adminId, Map<String, String> novos) {
        novos.forEach((chave, valor) -> {
            if (!PADROES.containsKey(chave)) {
                throw new RegraNegocioException("PARAMETRO_INVALIDO", "Parâmetro desconhecido: " + chave);
            }
            validar(chave, valor);
        });
        Map<String, String> resultado = todos();
        novos.forEach((chave, valor) -> resultado.put(chave, valor.trim()));
        if (Integer.parseInt(resultado.get(VISITA_HORA_INICIO)) >= Integer.parseInt(resultado.get(VISITA_HORA_FIM))) {
            throw new RegraNegocioException("PARAMETRO_INVALIDO", "O início do atendimento deve ser antes do fim.");
        }
        novos.forEach((chave, valor) -> {
            ParametroSistema p = repository.findByChave(chave).orElseGet(() -> {
                ParametroSistema novo = new ParametroSistema();
                novo.setChave(chave);
                return novo;
            });
            p.setValor(valor.trim());
            repository.save(p);
        });
        auditoria.registrar(adminId, "PARAMETROS_ALTERADOS", "parametro_sistema", null, novos);
        return todos();
    }

    private void validar(String chave, String valor) {
        try {
            if (chave.equals(VISITA_DIAS_SEMANA)) {
                for (String d : valor.split(",")) {
                    int dia = Integer.parseInt(d.trim());
                    if (dia < 1 || dia > 7) {
                        throw new NumberFormatException();
                    }
                }
                return;
            }
            int n = Integer.parseInt(valor.trim());
            boolean ok = switch (chave) {
                case VISITA_HORA_INICIO, VISITA_HORA_FIM -> n >= 0 && n <= 24;
                case PROPOSTA_VALIDADE_PADRAO_DIAS -> n >= 1 && n <= 30;
                case VISITA_DURACAO_MIN, VISITA_ANTECEDENCIA_MAX_DIAS -> n >= 1;
                default -> n >= 0;
            };
            if (!ok) {
                throw new NumberFormatException();
            }
        } catch (NumberFormatException e) {
            throw new RegraNegocioException("PARAMETRO_INVALIDO", "Valor inválido para " + chave + ": " + valor);
        }
    }
}
