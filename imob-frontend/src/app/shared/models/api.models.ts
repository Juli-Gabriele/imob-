/** `page` começa em 0. */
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

/** ProblemDetail (RFC 9457); `errors` traz os erros por campo nas falhas de validação. */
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

export interface Opcao<T = string> {
  value: T;
  label: string;
}
