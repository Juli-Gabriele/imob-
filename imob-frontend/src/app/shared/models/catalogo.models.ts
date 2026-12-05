/** Tipo de imóvel ou característica (`ItemResponse`). */
export interface ItemCatalogo {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface Cidade {
  id: number;
  codigoIbge: number;
  nome: string;
  uf: string;
}

export interface Bairro {
  id: number;
  cidadeId: number;
  nome: string;
}
