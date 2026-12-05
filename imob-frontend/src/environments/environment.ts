/**
 * Ambiente de produção. A API fica no mesmo domínio (proxy reverso em /api/v1).
 * Para trocar o endereço da API, altere apenas `apiUrl`.
 */
export const environment = {
  production: true,
  apiUrl: '/api/v1',
};
