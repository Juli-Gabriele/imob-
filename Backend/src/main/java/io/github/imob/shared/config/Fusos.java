package io.github.imob.shared.config;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;

/** Fuso de negócio (America/Sao_Paulo). O banco guarda em UTC; a API devolve com fuso (seção 1.2). */
public final class Fusos {

    public static final ZoneId NEGOCIO = ZoneId.of("America/Sao_Paulo");

    private Fusos() {
    }

    public static OffsetDateTime local(Instant instante) {
        return instante == null ? null : instante.atZone(NEGOCIO).toOffsetDateTime();
    }
}
