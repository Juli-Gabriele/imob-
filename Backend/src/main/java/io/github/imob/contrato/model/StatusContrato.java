package io.github.imob.contrato.model;

/** AGUARDANDO_ASSINATURAS → ASSINADO quando as três partes assinam; CANCELADO a qualquer momento antes disso. */
public enum StatusContrato {
    AGUARDANDO_ASSINATURAS,
    ASSINADO,
    CANCELADO
}
