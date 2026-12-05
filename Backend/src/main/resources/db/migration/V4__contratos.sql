-- Contratos e análise de documentos das negociações.
-- O corretor responsável analisa os documentos, emite o contrato e registra as assinaturas;
-- cliente e proprietário também podem assinar a própria parte pela plataforma.

CREATE TABLE analise_documento (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    negociacao_id BIGINT        NOT NULL,
    tipo          VARCHAR(40)   NOT NULL,
    status        VARCHAR(20)   NOT NULL,
    observacao    VARCHAR(1000),
    analisado_por BIGINT,
    analisado_em  DATETIME(6),
    criado_em     DATETIME(6)   NOT NULL,
    atualizado_em DATETIME(6)   NOT NULL,
    CONSTRAINT pk_analise_documento PRIMARY KEY (id),
    CONSTRAINT fk_analise_negociacao FOREIGN KEY (negociacao_id) REFERENCES negociacao (id),
    CONSTRAINT uk_analise_negociacao_tipo UNIQUE (negociacao_id, tipo)
);

CREATE TABLE contrato (
    id                       BIGINT         NOT NULL AUTO_INCREMENT,
    negociacao_id            BIGINT         NOT NULL,
    status                   VARCHAR(30)    NOT NULL,
    valor                    DECIMAL(15, 2) NOT NULL,
    data_inicio              DATE,
    prazo_meses              INT,
    clausulas                VARCHAR(4000),
    emitido_por              BIGINT         NOT NULL,
    assinatura_cliente_em    DATETIME(6),
    assinatura_proprietario_em DATETIME(6),
    assinatura_corretor_em   DATETIME(6),
    assinado_em              DATETIME(6),
    motivo_cancelamento      VARCHAR(1000),
    version                  BIGINT,
    criado_em                DATETIME(6)    NOT NULL,
    atualizado_em            DATETIME(6)    NOT NULL,
    CONSTRAINT pk_contrato PRIMARY KEY (id),
    CONSTRAINT fk_contrato_negociacao FOREIGN KEY (negociacao_id) REFERENCES negociacao (id)
);
CREATE INDEX ix_contrato_negociacao_status ON contrato (negociacao_id, status);
