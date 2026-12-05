import { WritableSignal } from '@angular/core';
import { Observable } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { NotificationToastService } from '../../core/services/notification-toast.service';

/** Liga `salvando` enquanto espera e mostra a mensagem de sucesso ou o erro do backend. */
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
