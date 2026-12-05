/**
 * Enums do domínio, iguais aos do backend (Spring). Cada um é uma lista `as const`
 * (útil para montar selects) e um tipo união derivado dela.
 */

export const PAPEIS = ['CLIENTE', 'PROPRIETARIO', 'CORRETOR', 'ADMIN'] as const;
export type Papel = (typeof PAPEIS)[number];

export const STATUS_CONTA = ['PENDENTE_ATIVACAO', 'ATIVA', 'INATIVA', 'BLOQUEADA', 'ANONIMIZADA'] as const;
export type StatusConta = (typeof STATUS_CONTA)[number];

export const TIPOS_PESSOA = ['PF', 'PJ'] as const;
export type TipoPessoa = (typeof TIPOS_PESSOA)[number];

export const VERIFICACOES = ['NAO_VERIFICADO', 'VERIFICADO'] as const;
export type Verificacao = (typeof VERIFICACOES)[number];

/** Finalidade de um imóvel. Um imóvel pode ter as duas (venda e aluguel). */
export const FINALIDADES = ['VENDA', 'ALUGUEL'] as const;
export type Finalidade = (typeof FINALIDADES)[number];

/** Eixo de aprovação do anúncio (seção 5.1). */
export const STATUS_APROVACAO = ['RASCUNHO', 'PENDENTE', 'APROVADO', 'REJEITADO', 'RETIRADO'] as const;
export type StatusAprovacao = (typeof STATUS_APROVACAO)[number];

/** Disponibilidade de cada finalidade (seção 5.1). */
export const STATUS_DISPONIBILIDADE = ['DISPONIVEL', 'EM_NEGOCIACAO', 'VENDIDO', 'ALUGADO', 'INDISPONIVEL'] as const;
export type StatusDisponibilidade = (typeof STATUS_DISPONIBILIDADE)[number];

export const STATUS_VISITA = [
  'SOLICITADA',
  'CONFIRMADA',
  'REAGENDAMENTO_SOLICITADO',
  'CANCELADA',
  'CONCLUIDA',
  'NAO_REALIZADA',
] as const;
export type StatusVisita = (typeof STATUS_VISITA)[number];

export const STATUS_PROPOSTA = [
  'ENVIADA',
  'EM_ANALISE',
  'ACEITA',
  'REJEITADA',
  'CONTRAPROPOSTA',
  'RETIRADA',
  'EXPIRADA',
  'SUSPENSA',
  'ENCERRADA',
] as const;
export type StatusProposta = (typeof STATUS_PROPOSTA)[number];

export const TIPOS_PROPOSTA = ['COMPRA', 'ALUGUEL'] as const;
export type TipoProposta = (typeof TIPOS_PROPOSTA)[number];

export const AUTORES_PROPOSTA = ['CLIENTE', 'PROPRIETARIO'] as const;
export type AutorProposta = (typeof AUTORES_PROPOSTA)[number];

export const ORIGENS_PROPOSTA = ['PLATAFORMA', 'EXTERNA'] as const;
export type OrigemProposta = (typeof ORIGENS_PROPOSTA)[number];

export const ETAPAS_NEGOCIACAO = [
  'APRESENTACAO_IMOVEIS',
  'VISITA',
  'PROPOSTA',
  'NEGOCIACAO_CONDICOES',
  'DOCUMENTACAO',
] as const;
export type EtapaNegociacao = (typeof ETAPAS_NEGOCIACAO)[number];

export const STATUS_NEGOCIACAO = ['EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA'] as const;
export type StatusNegociacao = (typeof STATUS_NEGOCIACAO)[number];

export const STATUS_ATENDIMENTO = ['ATIVO', 'ENCERRADO'] as const;
export type StatusAtendimento = (typeof STATUS_ATENDIMENTO)[number];

export const ORIGENS_ATENDIMENTO = [
  'CONVERSA',
  'VISITA',
  'PROPOSTA',
  'CADASTRO_CORRETOR',
  'ATRIBUICAO_ADMIN',
] as const;
export type OrigemAtendimento = (typeof ORIGENS_ATENDIMENTO)[number];

export const STATUS_CONVERSA = ['ABERTA', 'ARQUIVADA'] as const;
export type StatusConversa = (typeof STATUS_CONVERSA)[number];

/** Finalidade desejada nas preferências do cliente. */
export const FINALIDADES_DESEJADAS = ['COMPRA', 'ALUGUEL', 'AMBAS'] as const;
export type FinalidadeDesejada = (typeof FINALIDADES_DESEJADAS)[number];

export const ACEITA_CONDOMINIO = ['SIM', 'NAO', 'INDIFERENTE'] as const;
export type AceitaCondominio = (typeof ACEITA_CONDOMINIO)[number];

export const CRITERIOS = [
  'PRECO',
  'LOCALIZACAO',
  'TIPO',
  'QUARTOS',
  'CARACTERISTICAS',
  'BANHEIROS',
  'VAGAS',
  'AREA',
] as const;
export type Criterio = (typeof CRITERIOS)[number];
