import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';

import { mensagemErro } from '../../validators/validators';

/**
 * O campo projetado deve ter `id = fieldId` e `aria-describedby = fieldId + '-msg'`.
 * Erros do servidor entram como `{ servidor: 'mensagem' }`.
 */
@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="campo" [class.campo--erro]="erro()">
      <label class="rotulo" [attr.for]="fieldId()">
        {{ label() }}
        @if (obrigatorio()) {
          <span class="obrigatorio" aria-hidden="true">*</span>
        }
      </label>
      <ng-content />
      <p class="mensagem" [id]="fieldId() + '-msg'" [attr.aria-live]="erro() ? 'polite' : null">
        @if (erro(); as texto) {
          <span class="texto-erro">{{ texto }}</span>
        } @else if (hint()) {
          <span class="muted">{{ hint() }}</span>
        }
      </p>
    </div>
  `,
  styles: `
    .campo {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
    .rotulo {
      font-size: var(--font-size-sm);
      font-weight: 600;
      color: var(--color-text);
    }
    .obrigatorio {
      color: var(--color-danger);
      margin-left: 2px;
    }
    .mensagem {
      min-height: 1.2em;
      margin: 0;
      font-size: var(--font-size-xs);
    }
    .texto-erro {
      color: var(--color-danger);
      font-weight: 500;
    }
  `,
})
export class FormFieldComponent {
  readonly label = input.required<string>();
  readonly fieldId = input.required<string>();
  readonly control = input<AbstractControl | null>(null);
  readonly hint = input<string>('');
  readonly obrigatorio = input(false);

  /** Força a reavaliação do erro quando o controle muda de valor, de estado ou é tocado. */
  private readonly versao = signal(0);

  protected readonly erro = computed(() => {
    this.versao();
    const c = this.control();
    if (!c || !c.errors || !(c.touched || c.dirty)) {
      return null;
    }
    const [chave, valor] = Object.entries(c.errors)[0];
    return mensagemErro(chave, valor);
  });

  constructor() {
    effect((onCleanup) => {
      const c = this.control();
      if (!c) {
        return;
      }
      const inscricao = c.events.subscribe(() => this.versao.update((v) => v + 1));
      onCleanup(() => inscricao.unsubscribe());
    });
  }
}
