import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

import { Bairro, Cidade, ItemCatalogo, Page } from '../../shared/models';
import { ApiClient } from '../http/api.client';

/** Tipos e características ficam em cache na sessão. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly api = inject(ApiClient);

  private readonly tipos$ = this.api
    .get<ItemCatalogo[]>('/catalog/property-types')
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  private readonly caracteristicas$ = this.api
    .get<ItemCatalogo[]>('/catalog/features')
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  tipos(): Observable<ItemCatalogo[]> {
    return this.tipos$;
  }

  caracteristicas(): Observable<ItemCatalogo[]> {
    return this.caracteristicas$;
  }

  /** Sem cache: os usuários podem cadastrar cidades novas. */
  cidades(): Observable<Page<Cidade>> {
    return this.api.get<Page<Cidade>>('/catalog/cities', { size: 1000, sort: 'nome,asc' });
  }

  criarCidade(nome: string, uf: string): Observable<Cidade> {
    return this.api.post<Cidade>('/catalog/cities', { nome, uf });
  }

  bairros(cidadeId: number): Observable<Bairro[]> {
    return this.api.get<Bairro[]>(`/catalog/cities/${cidadeId}/neighborhoods`);
  }

  criarBairro(cidadeId: number, nome: string): Observable<Bairro> {
    return this.api.post<Bairro>(`/catalog/cities/${cidadeId}/neighborhoods`, { nome });
  }
}
