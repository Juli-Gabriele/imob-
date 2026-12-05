import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

import { Bairro, Cidade, ItemCatalogo, Page } from '../../shared/models';
import { ApiClient } from '../http/api.client';

/** Catálogo público (seção 11.3). Tipos e características ficam em cache na sessão. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly api = inject(ApiClient);

  private readonly tipos$ = this.api
    .get<ItemCatalogo[]>('/catalog/property-types')
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  private readonly caracteristicas$ = this.api
    .get<ItemCatalogo[]>('/catalog/features')
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  private readonly cidades$ = this.api
    .get<Page<Cidade>>('/catalog/cities', { size: 100, sort: 'nome,asc' })
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  tipos(): Observable<ItemCatalogo[]> {
    return this.tipos$;
  }

  caracteristicas(): Observable<ItemCatalogo[]> {
    return this.caracteristicas$;
  }

  cidades(): Observable<Page<Cidade>> {
    return this.cidades$;
  }

  bairros(cidadeId: number): Observable<Bairro[]> {
    return this.api.get<Bairro[]>(`/catalog/cities/${cidadeId}/neighborhoods`);
  }

  criarBairro(cidadeId: number, nome: string): Observable<Bairro> {
    return this.api.post<Bairro>(`/catalog/cities/${cidadeId}/neighborhoods`, { nome });
  }
}
