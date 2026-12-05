import { DestroyRef, Signal, effect, inject, signal, untracked } from '@angular/core';
import { Observable, Subscription } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';

/** Estado de uma leitura da API: valor, carregando e mensagem de erro. */
export interface Carga<T> {
  readonly valor: Signal<T | undefined>;
  readonly carregando: Signal<boolean>;
  readonly erro: Signal<string>;
  recarregar(): void;
  definir(valor: T): void;
}

/**
 * Carrega dados para uma tela. Com `params`, recarrega sempre que eles mudam
 * (a requisição anterior é cancelada). `recarregar()` usa os parâmetros atuais, então
 * mudar o parâmetro e recarregar em seguida faz uma requisição só.
 * Chame no construtor (contexto de injeção).
 */
export function carga<T, P = void>(fonte: (p: P) => Observable<T>, params?: () => P): Carga<T> {
  const valor = signal<T | undefined>(undefined);
  const carregando = signal(true);
  const erro = signal('');
  let inscricao: Subscription | undefined;
  let atual = undefined as P;
  let iniciado = false;

  const executar = (p: P) => {
    atual = p;
    iniciado = true;
    inscricao?.unsubscribe();
    carregando.set(true);
    erro.set('');
    inscricao = fonte(p).subscribe({
      next: (v) => {
        valor.set(v);
        carregando.set(false);
      },
      error: (e: unknown) => {
        erro.set(mensagemDeErro(e, 'Não foi possível carregar os dados. Tente novamente.'));
        carregando.set(false);
      },
    });
  };

  if (params) {
    // Se `recarregar()` já buscou estes parâmetros, o efeito não repete a requisição.
    effect(() => {
      const p = params();
      untracked(() => {
        if (!iniciado || !Object.is(p, atual)) {
          executar(p);
        }
      });
    });
  } else {
    executar(atual);
  }
  inject(DestroyRef).onDestroy(() => inscricao?.unsubscribe());

  return {
    valor: valor.asReadonly(),
    carregando: carregando.asReadonly(),
    erro: erro.asReadonly(),
    // Lê os parâmetros na hora: quem muda o parâmetro e chama recarregar() faz uma requisição só.
    recarregar: () => executar(params ? untracked(params) : atual),
    definir: (v) => valor.set(v),
  };
}
