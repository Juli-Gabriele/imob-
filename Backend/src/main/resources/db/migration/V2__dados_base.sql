-- Dados base (seção 9.3): tipos de imóvel, características, pesos padrão e parâmetros.
-- O admin inicial é criado pela aplicação a partir de ADMIN_EMAIL e ADMIN_INITIAL_PASSWORD, nunca aqui.

INSERT INTO tipo_imovel (nome, ativo) VALUES
    ('Apartamento', TRUE),
    ('Casa', TRUE),
    ('Casa de condomínio', TRUE),
    ('Cobertura', TRUE),
    ('Kitnet/Studio', TRUE),
    ('Sala comercial', TRUE),
    ('Loja', TRUE),
    ('Galpão', TRUE),
    ('Terreno', TRUE);

INSERT INTO caracteristica (nome, ativo) VALUES
    ('Piscina', TRUE),
    ('Churrasqueira', TRUE),
    ('Academia', TRUE),
    ('Varanda', TRUE),
    ('Varanda gourmet', TRUE),
    ('Elevador', TRUE),
    ('Portaria 24h', TRUE),
    ('Playground', TRUE),
    ('Salão de festas', TRUE),
    ('Aceita pets', TRUE),
    ('Mobiliado', TRUE),
    ('Ar-condicionado', TRUE),
    ('Quintal', TRUE),
    ('Jardim', TRUE),
    ('Área de serviço', TRUE);

INSERT INTO peso_compatibilidade (criterio, peso) VALUES
    ('PRECO', 25),
    ('LOCALIZACAO', 25),
    ('TIPO', 15),
    ('QUARTOS', 10),
    ('CARACTERISTICAS', 10),
    ('BANHEIROS', 5),
    ('VAGAS', 5),
    ('AREA', 5);

INSERT INTO parametro_sistema (chave, valor) VALUES
    ('visita.duracao_min', '60'),
    ('visita.hora_inicio', '8'),
    ('visita.hora_fim', '18'),
    ('visita.dias_semana', '1,2,3,4,5,6'),
    ('visita.antecedencia_min_horas', '2'),
    ('visita.antecedencia_max_dias', '60'),
    ('visita.intervalo_corretor_min', '30'),
    ('proposta.validade_padrao_dias', '7');
