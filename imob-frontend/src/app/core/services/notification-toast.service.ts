import { Injectable, signal } from '@angular/core';

export type TipoToast = 'sucesso' | 'erro' | 'info' | 'alerta';

export interface Toast {
  id: number;
  tipo: TipoToast;
  titulo?: string;
  mensagem: string;
}

/** Fila de mensagens rápidas (toasts) exibidas pelo `app-toast`, com `aria-live`. */
@Injectable({ providedIn: 'root' })
export class NotificationToastService {
  private proximoId = 1;
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  sucesso(mensagem: string, titulo?: string): void {
    this.mostrar('sucesso', mensagem, titulo);
  }

  erro(mensagem: string, titulo?: string): void {
    this.mostrar('erro', mensagem, titulo, 8000);
  }

  info(mensagem: string, titulo?: string): void {
    this.mostrar('info', mensagem, titulo);
  }

  alerta(mensagem: string, titulo?: string): void {
    this.mostrar('alerta', mensagem, titulo, 6500);
  }

  fechar(id: number): void {
    this._toasts.update((lista) => lista.filter((t) => t.id !== id));
  }

  private mostrar(tipo: TipoToast, mensagem: string, titulo?: string, duracaoMs = 4500): void {
    const toast: Toast = { id: this.proximoId++, tipo, titulo, mensagem };
    this._toasts.update((lista) => [...lista.slice(-4), toast]);
    setTimeout(() => this.fechar(toast.id), duracaoMs);
  }
}
