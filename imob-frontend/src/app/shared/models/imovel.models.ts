import { ItemCatalogo } from './catalogo.models';
import { Finalidade, StatusAprovacao, StatusDisponibilidade } from './enums';

/** Card de busca e listagem (`ImovelResumoResponse`). */
export interface ImovelResumo {
  id: number;
  titulo: string;
  tipo: string;
  venda: boolean;
  aluguel: boolean;
  precoVenda?: number;
  valorAluguel?: number;
  cidade: string;
  uf: string;
  bairro: string;
  quartos: number;
  banheiros: number;
  vagas: number;
  areaTotal?: number;
  capaUrl?: string;
  statusAprovacao: StatusAprovacao;
  dispVenda?: StatusDisponibilidade;
  dispAluguel?: StatusDisponibilidade;
  publicadoEm?: string;
}

/** Endereço. Logradouro, número e coordenadas exatas só vêm quando `completa` é true. */
export interface Localizacao {
  cep: string;
  uf: string;
  cidadeId: number;
  cidade: string;
  bairroId: number;
  bairro: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  latitude?: number;
  longitude?: number;
  completa: boolean;
}

export interface ImagemImovel {
  id: number;
  url: string;
  ordem: number;
  capa: boolean;
  mime: string;
  tamanho: number;
}

/**
 * Detalhe do imóvel (`ImovelDetalheResponse`). Os campos de gestão (proprietário,
 * motivo de rejeição, visualizações) só vêm para quem gerencia o imóvel.
 */
export interface ImovelDetalhe {
  id: number;
  titulo: string;
  descricao?: string;
  tipo: ItemCatalogo;
  venda: boolean;
  aluguel: boolean;
  precoVenda?: number;
  valorAluguel?: number;
  condominio?: number;
  iptu?: number;
  localizacao: Localizacao;
  areaTotal?: number;
  areaConstruida?: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  caracteristicas: ItemCatalogo[];
  imagens: ImagemImovel[];
  statusAprovacao: StatusAprovacao;
  dispVenda?: StatusDisponibilidade;
  dispAluguel?: StatusDisponibilidade;
  publicadoEm?: string;
  corretorId?: number;
  corretorNome?: string;
  proprietarioId?: number;
  proprietarioNome?: string;
  motivoRejeicao?: string;
  visualizacoes?: number;
  version?: number;
}

/** Filtros da busca pública (`GET /properties`). */
export interface FiltroImoveis {
  finalidade?: Finalidade;
  tipoId?: number;
  cidadeId?: number;
  bairroId?: number;
  precoMin?: number;
  precoMax?: number;
  quartosMin?: number;
  banheirosMin?: number;
  vagasMin?: number;
  areaMin?: number;
  areaMax?: number;
  caracteristicas?: number[];
  q?: string;
}

/** Ordenações aceitas pela busca: `publicadoEm`, `preco` (da finalidade) e `areaTotal`. */
export type OrdenacaoImoveis = 'publicadoEm,desc' | 'preco,asc' | 'preco,desc' | 'areaTotal,desc';

/** Criação e edição (`ImovelRequest`). */
export interface ImovelRequest {
  proprietarioId?: number;
  tipoId: number;
  titulo: string;
  descricao?: string;
  venda: boolean;
  aluguel: boolean;
  precoVenda?: number;
  valorAluguel?: number;
  condominio?: number;
  iptu?: number;
  cep: string;
  bairroId: number;
  logradouro: string;
  numero?: string;
  complemento?: string;
  latitude?: number;
  longitude?: number;
  areaTotal?: number;
  areaConstruida?: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  caracteristicas?: number[];
}

export interface DisponibilidadeRequest {
  finalidade: Finalidade;
  status: StatusDisponibilidade;
  motivo?: string;
}
