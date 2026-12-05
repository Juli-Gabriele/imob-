import { InjectionToken } from '@angular/core';

import { environment } from '../../../environments/environment';

export interface ApiConfig {
  apiUrl: string;
}

export const API_CONFIG = new InjectionToken<ApiConfig>('API_CONFIG', {
  providedIn: 'root',
  factory: () => ({ apiUrl: environment.apiUrl.replace(/\/$/, '') }),
});

export function apiPath(config: ApiConfig, caminho: string): string {
  return `${config.apiUrl}${caminho.startsWith('/') ? caminho : `/${caminho}`}`;
}

/** Arquivos vêm como caminho do servidor; prefixa a origem quando a API está em outro domínio. */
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
