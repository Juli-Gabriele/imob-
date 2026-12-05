import { Injectable, signal } from '@angular/core';

export interface OpcoesConfirmacao {
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  /** Destaca o botão de confirmar em vermelho (ações destrutivas). */
  perigo?: boolean;
  /** Exige que o usuário escreva uma justificativa antes de confirmar. */
  pedirJustificativa?: boolean;
  rotuloJustificativa?: string;
}

export interface ResultadoConfirmacao {
  confirmado: boolean;
  justificativa?: string;
}

interface PedidoAtivo extends OpcoesConfirmacao {
  resolver: (resultado: ResultadoConfirmacao) => void;
}

/**
 * Confirmação de ações destrutivas ou irreversíveis. O `app-confirm-dialog`, presente
 * uma vez no componente raiz, mostra o pedido ativo.
 *
 * ```ts
 * const { confirmado } = await this.confirmar.abrir({ titulo: 'Excluir', mensagem: '...', perigo: true });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly _pedido = signal<PedidoAtivo | null>(null);
  readonly pedido = this._pedido.asReadonly();

  abrir(opcoes: OpcoesConfirmacao): Promise<ResultadoConfirmacao> {
    this._pedido()?.resolver({ confirmado: false });
    return new Promise((resolver) => this._pedido.set({ ...opcoes, resolver }));
  }

  responder(resultado: ResultadoConfirmacao): void {
    const pedido = this._pedido();
    this._pedido.set(null);
    pedido?.resolver(resultado);
  }
}
