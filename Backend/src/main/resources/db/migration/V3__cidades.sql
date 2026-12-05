-- Cidades (seção 9.3). Carga inicial com as capitais e algumas cidades da região de São Paulo.
-- Para carregar todos os municípios do IBGE, crie uma migration nova (V4__...) com o restante.

INSERT INTO cidade (codigo_ibge, nome, nome_normalizado, uf) VALUES
    (1200401, 'Rio Branco', 'rio branco', 'AC'),
    (2704302, 'Maceió', 'maceio', 'AL'),
    (1600303, 'Macapá', 'macapa', 'AP'),
    (1302603, 'Manaus', 'manaus', 'AM'),
    (2927408, 'Salvador', 'salvador', 'BA'),
    (2304400, 'Fortaleza', 'fortaleza', 'CE'),
    (5300108, 'Brasília', 'brasilia', 'DF'),
    (3205309, 'Vitória', 'vitoria', 'ES'),
    (5208707, 'Goiânia', 'goiania', 'GO'),
    (2111300, 'São Luís', 'sao luis', 'MA'),
    (5103403, 'Cuiabá', 'cuiaba', 'MT'),
    (5002704, 'Campo Grande', 'campo grande', 'MS'),
    (3106200, 'Belo Horizonte', 'belo horizonte', 'MG'),
    (1501402, 'Belém', 'belem', 'PA'),
    (2507507, 'João Pessoa', 'joao pessoa', 'PB'),
    (4106902, 'Curitiba', 'curitiba', 'PR'),
    (2611606, 'Recife', 'recife', 'PE'),
    (2211001, 'Teresina', 'teresina', 'PI'),
    (3304557, 'Rio de Janeiro', 'rio de janeiro', 'RJ'),
    (2408102, 'Natal', 'natal', 'RN'),
    (4314902, 'Porto Alegre', 'porto alegre', 'RS'),
    (1100205, 'Porto Velho', 'porto velho', 'RO'),
    (1400100, 'Boa Vista', 'boa vista', 'RR'),
    (4205407, 'Florianópolis', 'florianopolis', 'SC'),
    (3550308, 'São Paulo', 'sao paulo', 'SP'),
    (2800308, 'Aracaju', 'aracaju', 'SE'),
    (1721000, 'Palmas', 'palmas', 'TO'),
    (3509502, 'Campinas', 'campinas', 'SP'),
    (3548708, 'São Bernardo do Campo', 'sao bernardo do campo', 'SP'),
    (3547809, 'Santo André', 'santo andre', 'SP'),
    (3518800, 'Guarulhos', 'guarulhos', 'SP'),
    (3534401, 'Osasco', 'osasco', 'SP'),
    (3548500, 'Santos', 'santos', 'SP'),
    (3552205, 'Sorocaba', 'sorocaba', 'SP'),
    (3543402, 'Ribeirão Preto', 'ribeirao preto', 'SP'),
    (3549904, 'São José dos Campos', 'sao jose dos campos', 'SP');

-- Alguns bairros de São Paulo para começar; o cadastro de imóvel pode criar outros.
INSERT INTO bairro (cidade_id, nome, nome_normalizado)
SELECT c.id, b.nome, b.nome_normalizado
FROM cidade c
CROSS JOIN (
    SELECT 'Pinheiros' AS nome, 'pinheiros' AS nome_normalizado
    UNION ALL SELECT 'Vila Madalena', 'vila madalena'
    UNION ALL SELECT 'Moema', 'moema'
    UNION ALL SELECT 'Itaim Bibi', 'itaim bibi'
    UNION ALL SELECT 'Jardins', 'jardins'
    UNION ALL SELECT 'Vila Mariana', 'vila mariana'
    UNION ALL SELECT 'Perdizes', 'perdizes'
    UNION ALL SELECT 'Tatuapé', 'tatuape'
    UNION ALL SELECT 'Santana', 'santana'
    UNION ALL SELECT 'Butantã', 'butanta'
) b
WHERE c.codigo_ibge = 3550308;
