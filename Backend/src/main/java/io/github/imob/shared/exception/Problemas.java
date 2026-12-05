package io.github.imob.shared.exception;

import org.slf4j.MDC;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Monta respostas de erro no formato ProblemDetail + {@code code} + {@code traceId} (seção 12.2). */
public final class Problemas {

    public static final String TRACE_ID = "traceId";

    private Problemas() {
    }

    public static ProblemDetail criar(HttpStatusCode status, String code, String title, String detail, String instance) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setType(URI.create("https://imobmais.com.br/erros/" + code.toLowerCase(Locale.ROOT).replace('_', '-')));
        pd.setTitle(title);
        if (instance != null) {
            pd.setInstance(URI.create(instance));
        }
        pd.setProperty("code", code);
        String traceId = MDC.get(TRACE_ID);
        if (traceId != null) {
            pd.setProperty(TRACE_ID, traceId);
        }
        return pd;
    }

    public static ProblemDetail comErros(ProblemDetail pd, List<Map<String, String>> erros) {
        pd.setProperty("errors", erros);
        return pd;
    }
}
