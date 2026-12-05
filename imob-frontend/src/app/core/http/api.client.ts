import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG, apiPath, paramsDe } from '../config/api.config';

/** Polling e contadores: uma falha não redireciona, não mostra aviso nem a barra de progresso. */
export const SEGUNDO_PLANO = new HttpContextToken(() => false);

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);

  get<T>(caminho: string, params: object = {}, segundoPlano = false): Observable<T> {
    return this.http.get<T>(this.url(caminho), {
      params: paramsDe(params),
      context: new HttpContext().set(SEGUNDO_PLANO, segundoPlano),
    });
  }

  post<T>(caminho: string, corpo: unknown = {}): Observable<T> {
    return this.http.post<T>(this.url(caminho), corpo);
  }

  put<T>(caminho: string, corpo: unknown = {}): Observable<T> {
    return this.http.put<T>(this.url(caminho), corpo);
  }

  patch<T>(caminho: string, corpo: unknown = {}): Observable<T> {
    return this.http.patch<T>(this.url(caminho), corpo);
  }

  delete<T>(caminho: string): Observable<T> {
    return this.http.delete<T>(this.url(caminho));
  }

  upload<T>(caminho: string, campo: string, arquivo: File): Observable<T> {
    const form = new FormData();
    form.append(campo, arquivo, arquivo.name);
    return this.http.post<T>(this.url(caminho), form);
  }

  url(caminho: string): string {
    return apiPath(this.config, caminho);
  }
}
