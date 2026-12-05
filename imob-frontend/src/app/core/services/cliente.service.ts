import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { API_CONFIG, urlArquivo } from '../config/api.config';
import { ApiClient } from '../http/api.client';
import {
  Favorito,
  Page,
  Preferencias,
  PreferenciasRequest,
  Recomendacao,
} from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly api = inject(ApiClient);
  private readonly config = inject(API_CONFIG);

  readonly favoritosIds = signal<ReadonlySet<number>>(new Set());

  favoritos(pagina: { page?: number; size?: number } = {}): Observable<Page<Favorito>> {
    return this.api
      .get<Page<Favorito>>('/clients/me/favorites', {
        page: pagina.page ?? 0,
        size: pagina.size ?? 12,
      })
      .pipe(
        map((p) => ({
          ...p,
          content: p.content.map((f) => ({
            ...f,
            imovel: { ...f.imovel, capaUrl: urlArquivo(this.config, f.imovel.capaUrl) },
          })),
        })),
        // Garante os corações dos favoritos desta página, mesmo além dos 100 carregados no login.
        tap((p) =>
          this.favoritosIds.update((s) => new Set([...s, ...p.content.map((f) => f.imovel.id)])),
        ),
      );
  }

  carregarFavoritosIds(): void {
    this.api.get<Page<Favorito>>('/clients/me/favorites', { size: 100 }, true).subscribe({
      next: (p) => this.favoritosIds.set(new Set(p.content.map((f) => f.imovel.id))),
      error: () => this.favoritosIds.set(new Set()),
    });
  }

  limparFavoritosIds(): void {
    this.favoritosIds.set(new Set());
  }

  favoritar(imovelId: number): Observable<void> {
    return this.api
      .put<void>(`/clients/me/favorites/${imovelId}`)
      .pipe(tap(() => this.favoritosIds.update((s) => new Set([...s, imovelId]))));
  }

  desfavoritar(imovelId: number): Observable<void> {
    return this.api
      .delete<void>(`/clients/me/favorites/${imovelId}`)
      .pipe(
        tap(() => this.favoritosIds.update((s) => new Set([...s].filter((id) => id !== imovelId)))),
      );
  }

  preferencias(): Observable<Preferencias> {
    return this.api.get<Preferencias>('/clients/me/preferences');
  }

  salvarPreferencias(req: PreferenciasRequest): Observable<Preferencias> {
    return this.api.put<Preferencias>('/clients/me/preferences', req);
  }

  recomendacoes(pagina: { page?: number; size?: number } = {}): Observable<Page<Recomendacao>> {
    return this.api
      .get<Page<Recomendacao>>('/clients/me/recommendations', {
        page: pagina.page ?? 0,
        size: pagina.size ?? 12,
      })
      .pipe(map((p) => this.comUrls(p)));
  }

  preferenciasDoCliente(clienteId: number): Observable<Preferencias> {
    return this.api.get<Preferencias>(`/clients/${clienteId}/preferences`);
  }

  recomendacoesDoCliente(
    clienteId: number,
    pagina: { page?: number; size?: number } = {},
  ): Observable<Page<Recomendacao>> {
    return this.api
      .get<Page<Recomendacao>>(`/clients/${clienteId}/recommendations`, {
        page: pagina.page ?? 0,
        size: pagina.size ?? 12,
      })
      .pipe(map((p) => this.comUrls(p)));
  }

  private comUrls(p: Page<Recomendacao>): Page<Recomendacao> {
    return {
      ...p,
      content: p.content.map((r) => ({
        ...r,
        imovel: { ...r.imovel, capaUrl: urlArquivo(this.config, r.imovel.capaUrl) },
      })),
    };
  }
}
