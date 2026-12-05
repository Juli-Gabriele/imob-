import { InjectionToken } from '@angular/core';

import { environment } from '../../../environments/environment';

export interface ApiConfig {
  /** URL base da API, ex.: `http://localhost:8080/api/v1`. */
  apiUrl: string;
}

export const API_CONFIG = new InjectionToken<ApiConfig>('API_CONFIG', {
  providedIn: 'root',
  factory: () => ({ apiUrl: environment.apiUrl.replace(/\/$/, '') }),
});

/** Junta a URL base com um caminho: `apiPath(cfg, '/properties')`. */
export function apiPath(config: ApiConfig, caminho: string): string {
  return `${config.apiUrl}${caminho.startsWith('/') ? caminho : `/${caminho}`}`;
}

/**
 * Arquivos servidos pela API (ex.: imagens) vêm como caminho absoluto do servidor
 * (`/api/v1/properties/1/images/2/file`). Esta função prefixa a origem da API quando
 * ela está em outro domínio (desenvolvimento).
 */
export function urlArquivo(config: ApiConfig, url: string | null | undefined): string | undefined {
  if (!url) {
    return undefined;
  }
  if (/^https?:\/\//.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const origem = /^https?:\/\/[^/]+/.exec(config.apiUrl)?.[0] ?? '';
  return `${origem}${url}`;
}

/** Converte um objeto em parâmetros de query, ignorando valores vazios. Arrays viram valores repetidos. */
export function paramsDe(obj: object): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {};
  for (const [chave, valor] of Object.entries(obj)) {
    if (valor === null || valor === undefined || valor === '') {
      continue;
    }
    if (Array.isArray(valor)) {
      if (valor.length) {
        params[chave] = valor.map(String);
      }
    } else {
      params[chave] = String(valor);
    }
  }
  return params;
}
