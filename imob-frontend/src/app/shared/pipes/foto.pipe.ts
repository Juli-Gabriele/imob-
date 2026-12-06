import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

import { API_CONFIG } from '../../core/config/api.config';
import { SEGUNDO_PLANO } from '../../core/http/api.client';

/**
 * Fotos de imóvel ainda não publicado só saem para quem está logado. A tag <img> não manda o
 * token, então a foto da API é baixada pelo HttpClient (que manda) e exibida como blob.
 */
@Injectable({ providedIn: 'root' })
export class FotoService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);
  private readonly cache = new Map<string, Observable<string | null>>();

  url(src: string | null | undefined): Observable<string | null> {
    if (!src) {
      return of(null);
    }
    if (!src.startsWith(this.config.apiUrl)) {
      return of(src);
    }
    let foto = this.cache.get(src);
    if (!foto) {
      foto = this.http
        .get(src, { responseType: 'blob', context: new HttpContext().set(SEGUNDO_PLANO, true) })
        .pipe(
          map((blob) => URL.createObjectURL(blob)),
          catchError(() => {
            this.cache.delete(src);
            return of(null);
          }),
          shareReplay(1),
        );
      this.cache.set(src, foto);
    }
    return foto;
  }
}

/** Uso: `[src]="url | foto | async"`. */
@Pipe({ name: 'foto' })
export class FotoPipe implements PipeTransform {
  private readonly fotos = inject(FotoService);

  transform(src: string | null | undefined): Observable<string | null> {
    return this.fotos.url(src);
  }
}
