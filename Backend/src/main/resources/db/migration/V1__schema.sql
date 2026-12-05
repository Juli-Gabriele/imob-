-- Imob+ — schema completo (seção 9). Compatível com MySQL 8 e com H2 em modo MySQL (dev/test).
-- Datas em UTC; valores monetários DECIMAL(15,2); enums como VARCHAR.

-- ---------- Contas ----------

CREATE TABLE usuario (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    email             VARCHAR(254) NOT NULL,
    senha_hash        VARCHAR(100),
    nome              VARCHAR(120),
    status            VARCHAR(30)  NOT NULL,
    tentativas_falhas INT          NOT NULL DEFAULT 0,
    bloqueado_ate     DATETIME(6),
    termos_versao     VARCHAR(20),
    termos_aceitos_em DATETIME(6),
    criado_em         DATETIME(6)  NOT NULL,
    atualizado_em     DATETIME(6)  NOT NULL,
    CONSTRAINT pk_usuario PRIMARY KEY (id),
    CONSTRAINT uk_usuario_email UNIQUE (email)
);

CREATE TABLE usuario_papel (
    usuario_id BIGINT      NOT NULL,
    papel      VARCHAR(20) NOT NULL,
    CONSTRAINT pk_usuario_papel PRIMARY KEY (usuario_id, papel),
    CONSTRAINT fk_usuario_papel_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE TABLE cliente (
    id              BIGINT       NOT NULL,
    nome            VARCHAR(120) NOT NULL,
    cpf             VARCHAR(11),
    telefone        VARCHAR(20),
    data_nascimento DATE,
    foto_url        VARCHAR(500),
    CONSTRAINT pk_cliente PRIMARY KEY (id),
    CONSTRAINT uk_cliente_cpf UNIQUE (cpf),
    CONSTRAINT fk_cliente_usuario FOREIGN KEY (id) REFERENCES usuario (id)
);

CREATE TABLE proprietario (
    id               BIGINT       NOT NULL,
    tipo_pessoa      VARCHAR(2)   NOT NULL,
    nome_razao       VARCHAR(150) NOT NULL,
    cpf              VARCHAR(11),
    cnpj             VARCHAR(14),
    telefone         VARCHAR(20),
    endereco_contato VARCHAR(300),
    verificacao      VARCHAR(20)  NOT NULL,
    CONSTRAINT pk_proprietario PRIMARY KEY (id),
    CONSTRAINT uk_proprietario_cpf UNIQUE (cpf),
    CONSTRAINT uk_proprietario_cnpj UNIQUE (cnpj),
    CONSTRAINT fk_proprietario_usuario FOREIGN KEY (id) REFERENCES usuario (id)
);

CREATE TABLE corretor (
    id         BIGINT       NOT NULL,
    nome       VARCHAR(120) NOT NULL,
    cpf        VARCHAR(11)  NOT NULL,
    telefone   VARCHAR(20),
    creci      VARCHAR(20)  NOT NULL,
    creci_uf   VARCHAR(2)   NOT NULL,
    disponivel BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_corretor PRIMARY KEY (id),
    CONSTRAINT uk_corretor_cpf UNIQUE (cpf),
    CONSTRAINT uk_corretor_creci UNIQUE (creci, creci_uf),
    CONSTRAINT fk_corretor_usuario FOREIGN KEY (id) REFERENCES usuario (id)
);

CREATE TABLE refresh_token (
    id              BIGINT      NOT NULL AUTO_INCREMENT,
    usuario_id      BIGINT      NOT NULL,
    token_hash      VARCHAR(64) NOT NULL,
    familia         VARCHAR(36) NOT NULL,
    criado_em       DATETIME(6) NOT NULL,
    expira_em       DATETIME(6) NOT NULL,
    revogado_em     DATETIME(6),
    substituido_por BIGINT,
    CONSTRAINT pk_refresh_token PRIMARY KEY (id),
    CONSTRAINT uk_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_token_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);
CREATE INDEX ix_refresh_token_familia ON refresh_token (familia);
CREATE INDEX ix_refresh_token_usuario ON refresh_token (usuario_id);

CREATE TABLE token_senha (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT      NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    tipo       VARCHAR(20) NOT NULL,
    criado_em  DATETIME(6) NOT NULL,
    expira_em  DATETIME(6) NOT NULL,
    usado_em   DATETIME(6),
    CONSTRAINT pk_token_senha PRIMARY KEY (id),
    CONSTRAINT uk_token_senha_hash UNIQUE (token_hash),
    CONSTRAINT fk_token_senha_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE TABLE atendimento (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    corretor_id   BIGINT,
    cliente_id    BIGINT      NOT NULL,
    status        VARCHAR(20) NOT NULL,
    origem        VARCHAR(30) NOT NULL,
    inicio        DATETIME(6) NOT NULL,
    fim           DATETIME(6),
    observacoes   VARCHAR(2000),
    criado_em     DATETIME(6) NOT NULL,
    atualizado_em DATETIME(6) NOT NULL,
    CONSTRAINT pk_atendimento PRIMARY KEY (id),
    CONSTRAINT fk_atendimento_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id),
    CONSTRAINT fk_atendimento_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id)
);
CREATE INDEX ix_atendimento_corretor_status ON atendimento (corretor_id, status);
CREATE INDEX ix_atendimento_cliente ON atendimento (cliente_id);

-- ---------- Catálogo ----------

CREATE TABLE cidade (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    codigo_ibge      INT          NOT NULL,
    nome             VARCHAR(120) NOT NULL,
    nome_normalizado VARCHAR(120) NOT NULL,
    uf               VARCHAR(2)   NOT NULL,
    CONSTRAINT pk_cidade PRIMARY KEY (id),
    CONSTRAINT uk_cidade_ibge UNIQUE (codigo_ibge)
);
CREATE INDEX ix_cidade_uf_nome ON cidade (uf, nome_normalizado);

CREATE TABLE bairro (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    cidade_id        BIGINT       NOT NULL,
    nome             VARCHAR(120) NOT NULL,
    nome_normalizado VARCHAR(120) NOT NULL,
    CONSTRAINT pk_bairro PRIMARY KEY (id),
    CONSTRAINT uk_bairro_cidade_nome UNIQUE (cidade_id, nome_normalizado),
    CONSTRAINT fk_bairro_cidade FOREIGN KEY (cidade_id) REFERENCES cidade (id)
);

CREATE TABLE tipo_imovel (
    id    BIGINT      NOT NULL AUTO_INCREMENT,
    nome  VARCHAR(60) NOT NULL,
    ativo BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_tipo_imovel PRIMARY KEY (id),
    CONSTRAINT uk_tipo_imovel_nome UNIQUE (nome)
);

CREATE TABLE caracteristica (
    id    BIGINT      NOT NULL AUTO_INCREMENT,
    nome  VARCHAR(60) NOT NULL,
    ativo BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_caracteristica PRIMARY KEY (id),
    CONSTRAINT uk_caracteristica_nome UNIQUE (nome)
);

CREATE TABLE parametro_sistema (
    id    BIGINT       NOT NULL AUTO_INCREMENT,
    chave VARCHAR(80)  NOT NULL,
    valor VARCHAR(200) NOT NULL,
    CONSTRAINT pk_parametro_sistema PRIMARY KEY (id),
    CONSTRAINT uk_parametro_chave UNIQUE (chave)
);

-- ---------- Imóveis ----------

CREATE TABLE imovel (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    proprietario_id  BIGINT        NOT NULL,
    corretor_id      BIGINT,
    tipo_id          BIGINT        NOT NULL,
    titulo           VARCHAR(120)  NOT NULL,
    descricao        VARCHAR(5000),
    venda            BOOLEAN       NOT NULL,
    aluguel          BOOLEAN       NOT NULL,
    preco_venda      DECIMAL(15, 2),
    valor_aluguel    DECIMAL(15, 2),
    condominio       DECIMAL(15, 2),
    iptu             DECIMAL(15, 2),
    cep              VARCHAR(8)    NOT NULL,
    bairro_id        BIGINT        NOT NULL,
    logradouro       VARCHAR(200)  NOT NULL,
    numero           VARCHAR(20),
    complemento      VARCHAR(100),
    latitude         DECIMAL(9, 6),
    longitude        DECIMAL(9, 6),
    area_total       DECIMAL(10, 2),
    area_construida  DECIMAL(10, 2),
    quartos          INT           NOT NULL,
    suites           INT           NOT NULL,
    banheiros        INT           NOT NULL,
    vagas            INT           NOT NULL,
    status_aprovacao VARCHAR(20)   NOT NULL,
    disp_venda       VARCHAR(20),
    disp_aluguel     VARCHAR(20),
    motivo_rejeicao  VARCHAR(500),
    visualizacoes    BIGINT        NOT NULL DEFAULT 0,
    publicado_em     DATETIME(6),
    version          BIGINT,
    criado_em        DATETIME(6)   NOT NULL,
    atualizado_em    DATETIME(6)   NOT NULL,
    CONSTRAINT pk_imovel PRIMARY KEY (id),
    CONSTRAINT ck_imovel_finalidade CHECK (venda = TRUE OR aluguel = TRUE),
    CONSTRAINT fk_imovel_proprietario FOREIGN KEY (proprietario_id) REFERENCES proprietario (id),
    CONSTRAINT fk_imovel_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id),
    CONSTRAINT fk_imovel_tipo FOREIGN KEY (tipo_id) REFERENCES tipo_imovel (id),
    CONSTRAINT fk_imovel_bairro FOREIGN KEY (bairro_id) REFERENCES bairro (id)
);
CREATE INDEX ix_imovel_aprov_venda ON imovel (status_aprovacao, disp_venda);
CREATE INDEX ix_imovel_aprov_aluguel ON imovel (status_aprovacao, disp_aluguel);
CREATE INDEX ix_imovel_bairro ON imovel (bairro_id);
CREATE INDEX ix_imovel_proprietario ON imovel (proprietario_id);
CREATE INDEX ix_imovel_corretor ON imovel (corretor_id);
CREATE INDEX ix_imovel_preco_venda ON imovel (preco_venda);
CREATE INDEX ix_imovel_valor_aluguel ON imovel (valor_aluguel);

CREATE TABLE imovel_caracteristica (
    imovel_id         BIGINT NOT NULL,
    caracteristica_id BIGINT NOT NULL,
    CONSTRAINT pk_imovel_caracteristica PRIMARY KEY (imovel_id, caracteristica_id),
    CONSTRAINT fk_imovel_caract_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id),
    CONSTRAINT fk_imovel_caract_caract FOREIGN KEY (caracteristica_id) REFERENCES caracteristica (id)
);

CREATE TABLE imagem_imovel (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    imovel_id     BIGINT       NOT NULL,
    caminho       VARCHAR(300) NOT NULL,
    nome_original VARCHAR(255),
    mime          VARCHAR(50)  NOT NULL,
    tamanho       BIGINT       NOT NULL,
    ordem         INT          NOT NULL,
    capa          BOOLEAN      NOT NULL,
    enviada_em    DATETIME(6)  NOT NULL,
    CONSTRAINT pk_imagem_imovel PRIMARY KEY (id),
    CONSTRAINT fk_imagem_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id)
);
CREATE INDEX ix_imagem_imovel ON imagem_imovel (imovel_id);

CREATE TABLE visualizacao_imovel (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    imovel_id  BIGINT      NOT NULL,
    usuario_id BIGINT,
    ip_hash    VARCHAR(64),
    visto_em   DATETIME(6) NOT NULL,
    CONSTRAINT pk_visualizacao_imovel PRIMARY KEY (id),
    CONSTRAINT fk_visualizacao_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id)
);
CREATE INDEX ix_visualizacao_usuario ON visualizacao_imovel (imovel_id, usuario_id, visto_em);
CREATE INDEX ix_visualizacao_ip ON visualizacao_imovel (imovel_id, ip_hash, visto_em);

CREATE TABLE favorito (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    cliente_id BIGINT      NOT NULL,
    imovel_id  BIGINT      NOT NULL,
    criado_em  DATETIME(6) NOT NULL,
    CONSTRAINT pk_favorito PRIMARY KEY (id),
    CONSTRAINT uk_favorito UNIQUE (cliente_id, imovel_id),
    CONSTRAINT fk_favorito_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_favorito_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id)
);

-- ---------- Compatibilidade ----------

CREATE TABLE preferencia_cliente (
    id                BIGINT         NOT NULL AUTO_INCREMENT,
    cliente_id        BIGINT         NOT NULL,
    finalidade        VARCHAR(10)    NOT NULL,
    preco_compra_min  DECIMAL(15, 2),
    preco_compra_max  DECIMAL(15, 2),
    preco_aluguel_min DECIMAL(15, 2),
    preco_aluguel_max DECIMAL(15, 2),
    preco_max_rigido  BOOLEAN        NOT NULL DEFAULT FALSE,
    quartos_min       INT,
    quartos_max       INT,
    banheiros_min     INT,
    vagas_min         INT,
    area_min          DECIMAL(10, 2),
    area_max          DECIMAL(10, 2),
    aceita_condominio VARCHAR(12),
    condominio_max    DECIMAL(15, 2),
    criado_em         DATETIME(6)    NOT NULL,
    atualizado_em     DATETIME(6)    NOT NULL,
    CONSTRAINT pk_preferencia_cliente PRIMARY KEY (id),
    CONSTRAINT uk_preferencia_cliente UNIQUE (cliente_id),
    CONSTRAINT fk_preferencia_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id)
);

CREATE TABLE preferencia_tipo (
    preferencia_id BIGINT NOT NULL,
    tipo_id        BIGINT NOT NULL,
    CONSTRAINT pk_preferencia_tipo PRIMARY KEY (preferencia_id, tipo_id),
    CONSTRAINT fk_pref_tipo_pref FOREIGN KEY (preferencia_id) REFERENCES preferencia_cliente (id) ON DELETE CASCADE,
    CONSTRAINT fk_pref_tipo_tipo FOREIGN KEY (tipo_id) REFERENCES tipo_imovel (id)
);

CREATE TABLE preferencia_cidade (
    preferencia_id BIGINT NOT NULL,
    cidade_id      BIGINT NOT NULL,
    CONSTRAINT pk_preferencia_cidade PRIMARY KEY (preferencia_id, cidade_id),
    CONSTRAINT fk_pref_cidade_pref FOREIGN KEY (preferencia_id) REFERENCES preferencia_cliente (id) ON DELETE CASCADE,
    CONSTRAINT fk_pref_cidade_cidade FOREIGN KEY (cidade_id) REFERENCES cidade (id)
);

CREATE TABLE preferencia_bairro (
    preferencia_id BIGINT NOT NULL,
    bairro_id      BIGINT NOT NULL,
    CONSTRAINT pk_preferencia_bairro PRIMARY KEY (preferencia_id, bairro_id),
    CONSTRAINT fk_pref_bairro_pref FOREIGN KEY (preferencia_id) REFERENCES preferencia_cliente (id) ON DELETE CASCADE,
    CONSTRAINT fk_pref_bairro_bairro FOREIGN KEY (bairro_id) REFERENCES bairro (id)
);

CREATE TABLE preferencia_caracteristica (
    preferencia_id    BIGINT NOT NULL,
    caracteristica_id BIGINT NOT NULL,
    CONSTRAINT pk_preferencia_caract PRIMARY KEY (preferencia_id, caracteristica_id),
    CONSTRAINT fk_pref_caract_pref FOREIGN KEY (preferencia_id) REFERENCES preferencia_cliente (id) ON DELETE CASCADE,
    CONSTRAINT fk_pref_caract_caract FOREIGN KEY (caracteristica_id) REFERENCES caracteristica (id)
);

CREATE TABLE peso_compatibilidade (
    id       BIGINT      NOT NULL AUTO_INCREMENT,
    criterio VARCHAR(30) NOT NULL,
    peso     INT         NOT NULL,
    CONSTRAINT pk_peso_compatibilidade PRIMARY KEY (id),
    CONSTRAINT uk_peso_criterio UNIQUE (criterio),
    CONSTRAINT ck_peso_faixa CHECK (peso BETWEEN 0 AND 100)
);

-- ---------- Mensagens ----------

CREATE TABLE conversa (
    id                 BIGINT      NOT NULL AUTO_INCREMENT,
    cliente_id         BIGINT      NOT NULL,
    corretor_id        BIGINT,
    imovel_id          BIGINT,
    atendimento_id     BIGINT      NOT NULL,
    status             VARCHAR(20) NOT NULL,
    ultima_mensagem_em DATETIME(6),
    criado_em          DATETIME(6) NOT NULL,
    atualizado_em      DATETIME(6) NOT NULL,
    CONSTRAINT pk_conversa PRIMARY KEY (id),
    CONSTRAINT fk_conversa_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_conversa_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id),
    CONSTRAINT fk_conversa_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id),
    CONSTRAINT fk_conversa_atendimento FOREIGN KEY (atendimento_id) REFERENCES atendimento (id)
);
CREATE INDEX ix_conversa_cliente ON conversa (cliente_id);
CREATE INDEX ix_conversa_corretor ON conversa (corretor_id);
CREATE INDEX ix_conversa_imovel ON conversa (imovel_id);

CREATE TABLE mensagem (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    conversa_id  BIGINT        NOT NULL,
    remetente_id BIGINT        NOT NULL,
    conteudo     VARCHAR(2000) NOT NULL,
    enviada_em   DATETIME(6)   NOT NULL,
    lida_em      DATETIME(6),
    CONSTRAINT pk_mensagem PRIMARY KEY (id),
    CONSTRAINT fk_mensagem_conversa FOREIGN KEY (conversa_id) REFERENCES conversa (id),
    CONSTRAINT fk_mensagem_remetente FOREIGN KEY (remetente_id) REFERENCES usuario (id)
);
CREATE INDEX ix_mensagem_conversa ON mensagem (conversa_id, enviada_em);

-- ---------- Visitas ----------

CREATE TABLE visita (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    cliente_id          BIGINT       NOT NULL,
    imovel_id           BIGINT       NOT NULL,
    corretor_id         BIGINT,
    finalidade          VARCHAR(10)  NOT NULL,
    inicio_solicitado   DATETIME(6)  NOT NULL,
    inicio_confirmado   DATETIME(6),
    duracao_min         INT          NOT NULL,
    status              VARCHAR(30)  NOT NULL,
    reagendamento_por   BIGINT,
    observacoes         VARCHAR(1000),
    motivo_cancelamento VARCHAR(500),
    resultado           VARCHAR(1000),
    version             BIGINT,
    criado_em           DATETIME(6)  NOT NULL,
    atualizado_em       DATETIME(6)  NOT NULL,
    CONSTRAINT pk_visita PRIMARY KEY (id),
    CONSTRAINT fk_visita_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_visita_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id),
    CONSTRAINT fk_visita_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id)
);
CREATE INDEX ix_visita_imovel_inicio ON visita (imovel_id, inicio_confirmado);
CREATE INDEX ix_visita_corretor_inicio ON visita (corretor_id, inicio_confirmado);
CREATE INDEX ix_visita_cliente ON visita (cliente_id);

-- ---------- Propostas ----------

CREATE TABLE proposta (
    id                 BIGINT         NOT NULL AUTO_INCREMENT,
    cliente_id         BIGINT         NOT NULL,
    imovel_id          BIGINT         NOT NULL,
    proprietario_id    BIGINT         NOT NULL,
    corretor_id        BIGINT,
    proposta_origem_id BIGINT,
    autor              VARCHAR(15)    NOT NULL,
    origem             VARCHAR(15)    NOT NULL,
    tipo               VARCHAR(10)    NOT NULL,
    valor              DECIMAL(15, 2) NOT NULL,
    condicoes          VARCHAR(2000),
    forma_pagamento    VARCHAR(200),
    validade           DATETIME(6)    NOT NULL,
    status             VARCHAR(20)    NOT NULL,
    justificativa      VARCHAR(1000),
    version            BIGINT,
    criado_em          DATETIME(6)    NOT NULL,
    atualizado_em      DATETIME(6)    NOT NULL,
    CONSTRAINT pk_proposta PRIMARY KEY (id),
    CONSTRAINT ck_proposta_valor CHECK (valor > 0),
    CONSTRAINT fk_proposta_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_proposta_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id),
    CONSTRAINT fk_proposta_proprietario FOREIGN KEY (proprietario_id) REFERENCES proprietario (id),
    CONSTRAINT fk_proposta_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id),
    CONSTRAINT fk_proposta_origem FOREIGN KEY (proposta_origem_id) REFERENCES proposta (id)
);
CREATE INDEX ix_proposta_imovel_tipo_status ON proposta (imovel_id, tipo, status);
CREATE INDEX ix_proposta_cliente ON proposta (cliente_id);
CREATE INDEX ix_proposta_status_validade ON proposta (status, validade);

CREATE TABLE historico_proposta (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    proposta_id   BIGINT      NOT NULL,
    status_de     VARCHAR(20),
    status_para   VARCHAR(20) NOT NULL,
    autor_id      BIGINT,
    justificativa VARCHAR(1000),
    data          DATETIME(6) NOT NULL,
    CONSTRAINT pk_historico_proposta PRIMARY KEY (id),
    CONSTRAINT fk_hist_proposta FOREIGN KEY (proposta_id) REFERENCES proposta (id)
);
CREATE INDEX ix_historico_proposta ON historico_proposta (proposta_id);

-- ---------- Negociações ----------

CREATE TABLE negociacao (
    id              BIGINT         NOT NULL AUTO_INCREMENT,
    imovel_id       BIGINT         NOT NULL,
    cliente_id      BIGINT         NOT NULL,
    proprietario_id BIGINT         NOT NULL,
    corretor_id     BIGINT,
    proposta_id     BIGINT,
    atendimento_id  BIGINT,
    tipo            VARCHAR(10)    NOT NULL,
    etapa           VARCHAR(30)    NOT NULL,
    status          VARCHAR(20)    NOT NULL,
    valor_final     DECIMAL(15, 2),
    inicio          DATETIME(6)    NOT NULL,
    conclusao       DATETIME(6),
    version         BIGINT,
    criado_em       DATETIME(6)    NOT NULL,
    atualizado_em   DATETIME(6)    NOT NULL,
    CONSTRAINT pk_negociacao PRIMARY KEY (id),
    CONSTRAINT fk_negociacao_imovel FOREIGN KEY (imovel_id) REFERENCES imovel (id),
    CONSTRAINT fk_negociacao_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_negociacao_proprietario FOREIGN KEY (proprietario_id) REFERENCES proprietario (id),
    CONSTRAINT fk_negociacao_corretor FOREIGN KEY (corretor_id) REFERENCES corretor (id),
    CONSTRAINT fk_negociacao_proposta FOREIGN KEY (proposta_id) REFERENCES proposta (id),
    CONSTRAINT fk_negociacao_atendimento FOREIGN KEY (atendimento_id) REFERENCES atendimento (id)
);
CREATE INDEX ix_negociacao_imovel_status ON negociacao (imovel_id, status);
CREATE INDEX ix_negociacao_cliente ON negociacao (cliente_id);
CREATE INDEX ix_negociacao_proprietario ON negociacao (proprietario_id);
CREATE INDEX ix_negociacao_corretor ON negociacao (corretor_id);

CREATE TABLE historico_negociacao (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    negociacao_id BIGINT      NOT NULL,
    autor_id      BIGINT,
    etapa_de      VARCHAR(30),
    etapa_para    VARCHAR(30),
    status_de     VARCHAR(20),
    status_para   VARCHAR(20),
    observacao    VARCHAR(2000),
    interna       BOOLEAN     NOT NULL DEFAULT FALSE,
    data          DATETIME(6) NOT NULL,
    CONSTRAINT pk_historico_negociacao PRIMARY KEY (id),
    CONSTRAINT fk_hist_negociacao FOREIGN KEY (negociacao_id) REFERENCES negociacao (id)
);
CREATE INDEX ix_historico_negociacao ON historico_negociacao (negociacao_id);

-- ---------- Notificações e auditoria ----------

CREATE TABLE notificacao (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    usuario_id   BIGINT       NOT NULL,
    tipo         VARCHAR(60)  NOT NULL,
    titulo       VARCHAR(150) NOT NULL,
    conteudo     VARCHAR(1000),
    recurso_tipo VARCHAR(40),
    recurso_id   BIGINT,
    criada_em    DATETIME(6)  NOT NULL,
    lida_em      DATETIME(6),
    CONSTRAINT pk_notificacao PRIMARY KEY (id),
    CONSTRAINT fk_notificacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);
CREATE INDEX ix_notificacao_usuario_lida ON notificacao (usuario_id, lida_em);
CREATE INDEX ix_notificacao_criada ON notificacao (criada_em);

CREATE TABLE auditoria (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    autor_id    BIGINT,
    acao        VARCHAR(60)   NOT NULL,
    entidade    VARCHAR(60)   NOT NULL,
    entidade_id BIGINT,
    dados_json  VARCHAR(4000),
    ip          VARCHAR(64),
    data        DATETIME(6)   NOT NULL,
    CONSTRAINT pk_auditoria PRIMARY KEY (id)
);
CREATE INDEX ix_auditoria_entidade ON auditoria (entidade, entidade_id);
CREATE INDEX ix_auditoria_data ON auditoria (data);
