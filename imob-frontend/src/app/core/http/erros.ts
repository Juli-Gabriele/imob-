import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

import { ApiProblem } from '../../shared/models';

/** Lê o ProblemDetail do backend, se houver. */
function problemaDe(erro: unknown): ApiProblem | null {
  if (erro instanceof HttpErrorResponse && erro.error && typeof erro.error === 'object' && 'status' in erro.error) {
    return erro.error as ApiProblem;
  }
  return null;
}

/** Mensagem amigável para exibir ao usuário. */
export function mensagemDeErro(erro: unknown, padrao = 'Não foi possível concluir a operação.'): string {
  if (erro instanceof HttpErrorResponse && erro.status === 0) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  return problemaDe(erro)?.detail ?? padrao;
}

export function codigoDeErro(erro: unknown): string | undefined {
  return problemaDe(erro)?.code;
}

/**
 * Coloca os erros por campo do backend (`errors[]`) nos controles do formulário, para
 * aparecerem embaixo de cada campo. Devolve true se algum campo foi marcado.
 */
export function aplicarErrosDeCampo(form: FormGroup, erro: unknown, mapa: Record<string, string> = {}): boolean {
  const erros = problemaDe(erro)?.errors ?? [];
  let marcou = false;
  for (const e of erros) {
    const caminho = mapa[e.field] ?? e.field;
    const controle = form.get(caminho) ?? form.get(caminho.split('.').pop() ?? caminho);
    if (controle) {
      controle.setErrors({ ...(controle.errors ?? {}), servidor: e.message });
      controle.markAsTouched();
      marcou = true;
    }
  }
  return marcou;
}
