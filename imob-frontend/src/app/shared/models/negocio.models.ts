import {
  AceitaCondominio,
  AutorProposta,
  Criterio,
  EtapaNegociacao,
  Finalidade,
  FinalidadeDesejada,
  OrigemAtendimento,
  OrigemProposta,
  Papel,
  StatusAtendimento,
  StatusConversa,
  StatusNegociacao,
  StatusProposta,
  StatusVisita,
  TipoProposta,
} from './enums';
import { ImovelResumo } from './imovel.models';

// ---------- Favoritos ----------

export interface Favorito {
  imovel: ImovelResumo;
  /** false quando o imóvel saiu de publicação. */
  disponivel: boolean;
  favoritadoEm: string;
}

// ---------- Preferências e compatibilidade ----------

export interface IdNome {
  id: number;
  nome: string;
}

export interface Preferencias {
  clienteId: number;
  finalidade: FinalidadeDesejada;
  tipos: IdNome[];
  cidades: IdNome[];
  bairros: IdNome[];
  precoCompraMin?: number;
  precoCompraMax?: number;
  precoAluguelMin?: number;
  precoAluguelMax?: number;
  precoMaxRigido: boolean;
  quartosMin?: number;
  quartosMax?: number;
  banheirosMin?: number;
  vagasMin?: number;
  areaMin?: number;
  areaMax?: number;
  aceitaCondominio?: AceitaCondominio;
  condominioMax?: number;
  caracteristicas: IdNome[];
}

export interface PreferenciasRequest {
  finalidade: FinalidadeDesejada;
  tipos?: number[];
  cidades?: number[];
  bairros?: number[];
  precoCompraMin?: number;
  precoCompraMax?: number;
  precoAluguelMin?: number;
  precoAluguelMax?: number;
  precoMaxRigido: boolean;
  quartosMin?: number;
  quartosMax?: number;
  banheirosMin?: number;
  vagasMin?: number;
  areaMin?: number;
  areaMax?: number;
  aceitaCondominio?: AceitaCondominio;
  condominioMax?: number;
  caracteristicas?: number[];
}

export interface CriterioAvaliado {
  criterio: Criterio;
  nota: number;
}

/** Recomendação com nota de 0 a 100 e a justificativa por critério. */
export interface Recomendacao {
  imovel: ImovelResumo;
  nota: number;
  finalidadeAvaliada?: Finalidade;
  atendidos: CriterioAvaliado[];
  parcialmenteAtendidos: CriterioAvaliado[];
  naoAtendidos: CriterioAvaliado[];
  aviso: string;
}

// ---------- Visitas ----------

export interface Visita {
  id: number;
  imovelId: number;
  imovelTitulo: string;
  clienteId: number;
  clienteNome: string;
  corretorId?: number;
  corretorNome?: string;
  finalidade: Finalidade;
  status: StatusVisita;
  inicioSolicitado: string;
  inicioConfirmado?: string;
  duracaoMin: number;
  reagendamentoPor?: number;
  observacoes?: string;
  motivoCancelamento?: string;
  resultado?: string;
  version?: number;
}

export interface SolicitarVisitaRequest {
  propertyId: number;
  clientId?: number;
  finalidade?: Finalidade;
  inicio: string;
  observacoes?: string;
}

export interface HorarioLivre {
  inicio: string;
  fim: string;
}

// ---------- Propostas ----------

export interface Proposta {
  id: number;
  imovelId: number;
  imovelTitulo: string;
  clienteId: number;
  clienteNome: string;
  /** Só aparece para quem pode ver o contato (RN22). */
  clienteContato?: { email: string; telefone?: string };
  proprietarioId: number;
  corretorId?: number;
  propostaOrigemId?: number;
  autor: AutorProposta;
  origem: OrigemProposta;
  tipo: TipoProposta;
  valor: number;
  condicoes?: string;
  formaPagamento?: string;
  validade: string;
  status: StatusProposta;
  justificativa?: string;
  criadaEm?: string;
  version?: number;
}

export interface HistoricoProposta {
  de?: StatusProposta;
  para: StatusProposta;
  autorId?: number;
  justificativa?: string;
  data: string;
}

export interface PropostaDetalhe {
  proposta: Proposta;
  historico: HistoricoProposta[];
  cadeia: Proposta[];
}

export interface PropostaRequest {
  propertyId: number;
  clientId?: number;
  tipo: TipoProposta;
  valor: number;
  condicoes?: string;
  formaPagamento?: string;
  validadeDias?: number;
}

// ---------- Negociações ----------

export interface Negociacao {
  id: number;
  imovelId: number;
  imovelTitulo: string;
  clienteId: number;
  clienteNome: string;
  proprietarioId: number;
  proprietarioNome: string;
  corretorId?: number;
  corretorNome?: string;
  propostaId?: number;
  tipo: TipoProposta;
  etapa: EtapaNegociacao;
  status: StatusNegociacao;
  valorFinal?: number;
  inicio: string;
  conclusao?: string;
  version?: number;
}

export interface HistoricoNegociacao {
  autorId?: number;
  etapaDe?: EtapaNegociacao;
  etapaPara?: EtapaNegociacao;
  statusDe?: StatusNegociacao;
  statusPara?: StatusNegociacao;
  observacao?: string;
  interna: boolean;
  data: string;
}

export interface NegociacaoDetalhe {
  negociacao: Negociacao;
  historico: HistoricoNegociacao[];
}

// ---------- Contato pelo WhatsApp ----------

export type SituacaoContato = 'DISPONIVEL' | 'SEM_TELEFONE' | 'TELEFONE_INVALIDO' | 'NAO_ASSOCIADO';

/** Contato de uma parte para conversa externa. O `link` (wa.me) só vem com telefone válido. */
export interface ContatoWhatsapp {
  papel: Papel;
  nome?: string;
  situacao: SituacaoContato;
  link?: string;
}

// ---------- Mensagens ----------

export interface Conversa {
  id: number;
  clienteId: number;
  clienteNome: string;
  corretorId?: number;
  corretorNome?: string;
  imovelId?: number;
  imovelTitulo?: string;
  status: StatusConversa;
  ultimaMensagemEm?: string;
  naoLidas: number;
}

/** O conteúdo já vem com HTML escapado pelo backend. */
export interface Mensagem {
  id: number;
  conversaId: number;
  remetenteId: number;
  conteudo: string;
  enviadaEm: string;
  lidaEm?: string;
}

// ---------- Notificações ----------

export interface Notificacao {
  id: number;
  tipo: string;
  titulo: string;
  conteudo?: string;
  recursoTipo?: string;
  recursoId?: number;
  criadaEm: string;
  lidaEm?: string;
}

// ---------- Atendimentos (corretor) ----------

export interface ClienteAtendido {
  id: number;
  nome: string;
  email: string;
  cpf?: string;
  telefone?: string;
  dataNascimento?: string;
  contaAtiva: boolean;
}

export interface Atendimento {
  id: number;
  corretorId?: number;
  corretorNome?: string;
  clienteId: number;
  clienteNome: string;
  status: StatusAtendimento;
  origem: OrigemAtendimento;
  inicio: string;
  fim?: string;
  observacoes?: string;
}

// ---------- Contratos e análise de documentos ----------

export type TipoAnalise =
  | 'DOCUMENTOS_PESSOAIS'
  | 'COMPROVANTE_RENDA'
  | 'ANALISE_CREDITO'
  | 'ANALISE_CADASTRAL'
  | 'GARANTIA_LOCATICIA'
  | 'MATRICULA_IMOVEL'
  | 'CERTIDOES_NEGATIVAS'
  | 'DOCUMENTOS_PROPRIETARIO';
export type StatusAnalise = 'PENDENTE' | 'APROVADO' | 'REPROVADO';
export type StatusContrato = 'AGUARDANDO_ASSINATURAS' | 'ASSINADO' | 'CANCELADO';
export type ParteContrato = 'CLIENTE' | 'PROPRIETARIO' | 'CORRETOR';

export interface AnaliseDocumento {
  tipo: TipoAnalise;
  descricao: string;
  status: StatusAnalise;
  observacao?: string;
  analisadoPor?: number;
  analisadoEm?: string;
}

export interface Assinatura {
  parte: ParteContrato;
  nome: string;
  assinadoEm?: string;
}

export interface Contrato {
  id: number;
  status: StatusContrato;
  valor: number;
  dataInicio?: string;
  prazoMeses?: number;
  clausulas?: string;
  emitidoEm: string;
  assinaturas: Assinatura[];
  assinadoEm?: string;
  motivoCancelamento?: string;
}

export interface NegociacaoResumo {
  id: number;
  imovelId: number;
  imovelTitulo: string;
  tipo: TipoProposta;
  etapa: EtapaNegociacao;
  status: StatusNegociacao;
  clienteId: number;
  clienteNome: string;
  proprietarioId: number;
  proprietarioNome: string;
  corretorId?: number;
  corretorNome?: string;
  valorProposta?: number;
}

/** Análises de documentos e contrato de uma negociação. */
export interface Dossie {
  negociacao: NegociacaoResumo;
  analises: AnaliseDocumento[];
  analisesAprovadas: number;
  contrato?: Contrato;
  podeEmitir: boolean;
}

export interface EmitirContratoRequest {
  valor: number;
  dataInicio?: string;
  prazoMeses?: number;
  clausulas?: string;
}
