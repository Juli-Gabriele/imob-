import { WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { NotificationToastService } from '../../core/services/notification-toast.service';

/**
 * Executa uma ação da API no padrão das telas: liga `salvando` enquanto espera,
 * mostra a mensagem de sucesso ou o erro devolvido pelo backend.
 */
export function executarAcao<T>(
  acao: Observable<T>,
  toast: NotificationToastService,
  mensagem: string,
  opcoes: { salvando?: WritableSignal<boolean>; aoConcluir?: (valor: T) => void } = {},
): void {
  opcoes.salvando?.set(true);
  acao.subscribe({
    next: (valor) => {
      opcoes.salvando?.set(false);
      opcoes.aoConcluir?.(valor);
      toast.sucesso(mensagem);
    },
    error: (e: unknown) => {
      opcoes.salvando?.set(false);
      toast.erro(mensagemDeErro(e));
    },
  });
}
