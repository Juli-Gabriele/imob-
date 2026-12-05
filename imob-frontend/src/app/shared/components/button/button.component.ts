import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type VarianteBotao = 'primario' | 'secundario' | 'contorno' | 'fantasma' | 'perigo';
export type TamanhoBotao = 'sm' | 'md' | 'lg';

/** Aplicado sobre o `<button>` nativo para manter a acessibilidade. */
@Component({
  selector: 'button[appButton], a[appButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': 'desabilitado() || carregando() ? true : null',
    '[attr.aria-busy]': 'carregando() ? true : null',
    '[attr.aria-disabled]': 'desabilitado() || carregando() ? true : null',
  },
  template: `
    @if (carregando()) {
      <span class="spinner" aria-hidden="true"></span>
      <span class="sr-only">Carregando</span>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      min-height: 44px;
      padding: 0 var(--space-5);
      border: 1px solid transparent;
      border-radius: var(--radius-field);
      font-weight: 600;
      font-size: var(--font-size-sm);
      line-height: 1;
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
      transition:
        background var(--transition),
        color var(--transition),
        border-color var(--transition);
    }
    :host(:hover) {
      text-decoration: none;
    }
    :host([disabled]),
    :host([aria-disabled='true']) {
      opacity: 0.6;
      cursor: not-allowed;
      pointer-events: none;
    }
    :host(.sm) {
      min-height: 36px;
      padding: 0 var(--space-3);
    }
    :host(.lg) {
      min-height: 52px;
      padding: 0 var(--space-6);
      font-size: var(--font-size-md);
    }
    :host(.bloco) {
      width: 100%;
    }
    :host(.primario) {
      background: var(--color-primary);
      color: var(--color-on-dark);
    }
    :host(.primario:hover) {
      background: var(--color-primary-hover);
    }
    :host(.secundario) {
      background: var(--color-light);
      color: var(--color-primary);
    }
    :host(.secundario:hover) {
      background: var(--color-primary-soft);
    }
    :host(.contorno) {
      background: transparent;
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
    :host(.contorno:hover) {
      background: var(--color-light);
    }
    :host(.fantasma) {
      background: transparent;
      color: var(--color-text);
    }
    :host(.fantasma:hover) {
      background: var(--color-surface);
    }
    :host(.perigo) {
      background: var(--color-danger);
      color: var(--color-on-dark);
    }
    :host(.perigo:hover) {
      background: #b91c1c;
    }
    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      animation: girar 0.7s linear infinite;
    }
    @keyframes girar {
      to {
        transform: rotate(360deg);
      }
    }
  `,
})
export class ButtonComponent {
  readonly variante = input<VarianteBotao>('primario');
  readonly tamanho = input<TamanhoBotao>('md');
  readonly carregando = input(false);
  readonly desabilitado = input(false);
  readonly bloco = input(false);

  protected readonly classes = computed(
    () => `${this.variante()} ${this.tamanho()}${this.bloco() ? ' bloco' : ''}`,
  );
}
