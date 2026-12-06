import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  ContatoWhatsapp,
  DisponibilidadeRequest,
  FiltroImoveis,
  ImagemImovel,
  ImovelDetalhe,
  ImovelRequest,
  ImovelResumo,
  OrdenacaoImoveis,
  Page,
  StatusAprovacao,
} from '../../shared/models';
import { API_CONFIG, urlArquivo } from '../config/api.config';
import { ApiClient } from '../http/api.client';

export interface IndicadoresImovel {
  imovelId: number;
  visualizacoes: number;
  favoritos: number;
  visitas: Record<string, number>;
  propostas: Record<string, number>;
}

@Injectable({ providedIn: 'root' })
export class ImovelService {
  private readonly api = inject(ApiClient);
  private readonly config = inject(API_CONFIG);

  buscar(
    filtro: FiltroImoveis,
    pagina: { page?: number; size?: number; sort?: OrdenacaoImoveis } = {},
  ): Observable<Page<ImovelResumo>> {
    return this.api
      .get<Page<ImovelResumo>>('/properties', {
        ...filtro,
        page: pagina.page ?? 0,
        size: pagina.size ?? 12,
        sort: pagina.sort,
      })
      .pipe(map((p) => this.paginaComUrls(p)));
  }

  destaques(quantidade = 6): Observable<ImovelResumo[]> {
    return this.buscar({}, { page: 0, size: quantidade, sort: 'publicadoEm,desc' }).pipe(
      map((p) => p.content),
    );
  }

  detalhe(id: number): Observable<ImovelDetalhe> {
    return this.api
      .get<ImovelDetalhe>(`/properties/${id}`)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  doProprietario(pagina: { page?: number; size?: number } = {}): Observable<Page<ImovelResumo>> {
    return this.api
      .get<Page<ImovelResumo>>('/owners/me/properties', {
        page: pagina.page ?? 0,
        size: pagina.size ?? 50,
      })
      .pipe(map((p) => this.paginaComUrls(p)));
  }

  doCorretor(pagina: { page?: number; size?: number } = {}): Observable<Page<ImovelResumo>> {
    return this.api
      .get<Page<ImovelResumo>>('/brokers/me/properties', {
        page: pagina.page ?? 0,
        size: pagina.size ?? 50,
      })
      .pipe(map((p) => this.paginaComUrls(p)));
  }

  indicadores(id: number): Observable<IndicadoresImovel> {
    return this.api.get<IndicadoresImovel>(`/owners/me/properties/${id}/stats`);
  }

  contatoCorretor(id: number): Observable<ContatoWhatsapp> {
    return this.api.get<ContatoWhatsapp>(`/owners/me/properties/${id}/broker-contact`);
  }

  criar(req: ImovelRequest): Observable<ImovelDetalhe> {
    return this.api
      .post<ImovelDetalhe>('/properties', req)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  editar(id: number, req: ImovelRequest): Observable<ImovelDetalhe> {
    return this.api
      .patch<ImovelDetalhe>(`/properties/${id}`, req)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  /** Envia para aprovação (RASCUNHO, REJEITADO ou RETIRADO → PENDENTE). */
  submeter(id: number): Observable<ImovelDetalhe> {
    return this.api
      .post<ImovelDetalhe>(`/properties/${id}/submit`)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  /** Retira de publicação (APROVADO → RETIRADO). */
  retirar(id: number): Observable<ImovelDetalhe> {
    return this.api
      .post<ImovelDetalhe>(`/properties/${id}/withdraw`)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  mudarDisponibilidade(id: number, req: DisponibilidadeRequest): Observable<ImovelDetalhe> {
    return this.api
      .patch<ImovelDetalhe>(`/properties/${id}/availability`, req)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  enviarImagem(id: number, arquivo: File): Observable<ImagemImovel> {
    return this.api
      .upload<ImagemImovel>(`/properties/${id}/images`, 'arquivo', arquivo)
      .pipe(map((img) => ({ ...img, url: urlArquivo(this.config, img.url) ?? img.url })));
  }

  definirCapa(id: number, imagemId: number): Observable<ImagemImovel[]> {
    return this.api
      .patch<ImagemImovel[]>(`/properties/${id}/images/${imagemId}`, { capa: true })
      .pipe(
        map((lista) =>
          lista.map((img) => ({ ...img, url: urlArquivo(this.config, img.url) ?? img.url })),
        ),
      );
  }

  removerImagem(id: number, imagemId: number): Observable<void> {
    return this.api.delete<void>(`/properties/${id}/images/${imagemId}`);
  }

  porAprovacao(
    status: StatusAprovacao,
    pagina: { page?: number; size?: number } = {},
  ): Observable<Page<ImovelResumo>> {
    return this.api
      .get<Page<ImovelResumo>>('/admin/properties', {
        approval: status,
        page: pagina.page ?? 0,
        size: pagina.size ?? 20,
      })
      .pipe(map((p) => this.paginaComUrls(p)));
  }

  /** O corretor responsável aprova o anúncio. */
  aprovar(id: number): Observable<ImovelDetalhe> {
    return this.api
      .patch<ImovelDetalhe>(`/properties/${id}/approve`)
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  rejeitar(id: number, motivo: string): Observable<ImovelDetalhe> {
    return this.api
      .patch<ImovelDetalhe>(`/properties/${id}/reject`, { motivo })
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  definirCorretor(id: number, corretorId: number | null): Observable<ImovelDetalhe> {
    return this.api
      .patch<ImovelDetalhe>(`/admin/properties/${id}/broker`, { corretorId })
      .pipe(map((i) => this.detalheComUrls(i)));
  }

  private paginaComUrls(p: Page<ImovelResumo>): Page<ImovelResumo> {
    return {
      ...p,
      content: p.content.map((i) => ({ ...i, capaUrl: urlArquivo(this.config, i.capaUrl) })),
    };
  }

  private detalheComUrls(i: ImovelDetalhe): ImovelDetalhe {
    return {
      ...i,
      imagens: i.imagens.map((img) => ({
        ...img,
        url: urlArquivo(this.config, img.url) ?? img.url,
      })),
    };
  }
}
