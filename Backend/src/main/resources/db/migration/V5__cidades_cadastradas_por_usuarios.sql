-- Usuários podem cadastrar cidades que não estão na lista inicial do IBGE.
ALTER TABLE cidade MODIFY COLUMN codigo_ibge INT NULL;
