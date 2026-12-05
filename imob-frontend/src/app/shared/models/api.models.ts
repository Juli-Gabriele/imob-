/** Página no formato do backend (`PageResponse`, seção 12.3). `page` começa em 0. */
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface FieldError {
  field: string;
  message: string;
}

/**
 * Erro padrão da API: ProblemDetail (RFC 9457) com `code` estável (seção 12.2).
 * `errors` traz os erros por campo nas falhas de validação.
 */
export interface ApiProblem {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  errors?: FieldError[];
}

/** Opção genérica para selects. */
export interface Opcao<T = string> {
  value: T;
  label: string;
}
