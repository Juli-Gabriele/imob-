import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { Conversa, CorretorContato, Mensagem, Notificacao, Page } from '../../shared/models';
import { ApiClient } from '../http/api.client';

@Injectable({ providedIn: 'root' })
export class MensagemService {
  private readonly api = inject(ApiClient);

  conversas(pagina: { page?: number; size?: number } = {}): Observable<Page<Conversa>> {
    return this.api.get<Page<Conversa>>('/conversations', {
      page: pagina.page ?? 0,
      size: pagina.size ?? 50,
    });
  }

  /** Corretores ativos com o link de WhatsApp de cada um. */
  corretores(): Observable<CorretorContato[]> {
    return this.api.get<CorretorContato[]>('/brokers/contacts');
  }

  /** Cliente informa o imóvel; corretor informa o cliente. Devolve a conversa existente se já houver. */
  iniciar(req: { propertyId?: number; clientId?: number }): Observable<Conversa> {
    return this.api.post<Conversa>('/conversations', req);
  }

  mensagens(conversaId: number, aposId?: number, segundoPlano = false): Observable<Mensagem[]> {
    return this.api.get<Mensagem[]>(
      `/conversations/${conversaId}/messages`,
      { after: aposId, size: 100 },
      segundoPlano,
    );
  }

  enviar(conversaId: number, conteudo: string): Observable<Mensagem> {
    return this.api.post<Mensagem>(`/conversations/${conversaId}/messages`, { conteudo });
  }

  marcarLidas(conversaId: number): Observable<void> {
    return this.api.patch<void>(`/conversations/${conversaId}/read`);
  }
}

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly api = inject(ApiClient);
  readonly naoLidas = signal(0);

  listar(
    filtro: { unread?: boolean; page?: number; size?: number } = {},
  ): Observable<Page<Notificacao>> {
    return this.api.get<Page<Notificacao>>('/notifications', { size: 20, ...filtro });
  }

  atualizarContador(): void {
    this.api.get<{ count: number }>('/notifications/unread-count', {}, true).subscribe({
      next: (r) => this.naoLidas.set(r.count),
      error: () => undefined,
    });
  }

  marcarLida(id: number): Observable<void> {
    return this.api
      .patch<void>(`/notifications/${id}/read`)
      .pipe(tap(() => this.naoLidas.update((n) => Math.max(0, n - 1))));
  }

  marcarTodas(): Observable<void> {
    return this.api.patch<void>('/notifications/read-all').pipe(tap(() => this.naoLidas.set(0)));
  }
}
