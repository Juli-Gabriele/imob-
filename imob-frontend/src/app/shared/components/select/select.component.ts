import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { Opcao } from '../../models';

/**
 * Select nativo estilizado, compatível com Reactive Forms. Os valores das opções
 * podem ser número ou texto; a opção vazia representa `null`.
 *
 * `<app-select inputId="tipo" [opcoes]="tipos" placeholder="Todos" formControlName="tipoId" />`
 */
@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
    <select
      class="native-select"
      [id]="inputId()"
      [disabled]="desabilitado()"
      [attr.aria-invalid]="invalido() ? true : null"
      [attr.aria-describedby]="describedBy() || null"
      [attr.aria-label]="ariaLabel() || null"
      (change)="aoMudar($any($event.target).value)"
      (blur)="aoTocar()"
    >
      @if (placeholder() !== null) {
        <option value="" [selected]="valor() === null">{{ placeholder() }}</option>
      }
      @for (opcao of opcoes(); track opcao.value; let i = $index) {
        <option [value]="i" [selected]="opcao.value === valor()">{{ opcao.label }}</option>
      }
    </select>
  `,
  styles: `
    :host { display: block; }
    select {
      appearance: none;
      padding-right: var(--space-6);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%236B7280' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 12px center;
      cursor: pointer;
    }
  `,
})
export class SelectComponent<T extends string | number = string | number> implements ControlValueAccessor {
  readonly opcoes = input<Opcao<T>[]>([]);
  readonly inputId = input.required<string>();
  /** Texto da opção vazia. Use `null` para não exibir a opção vazia. */
  readonly placeholder = input<string | null>('Selecione');
  readonly invalido = input(false);
  readonly describedBy = input<string>('');
  readonly ariaLabel = input<string>('');

  protected readonly valor = signal<T | null>(null);
  protected readonly desabilitado = signal(false);

  private onChange: (valor: T | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(valor: T | null): void {
    this.valor.set(valor ?? null);
  }

  registerOnChange(fn: (valor: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado.set(desabilitado);
  }

  protected aoMudar(indice: string): void {
    const novo = indice === '' ? null : (this.opcoes()[Number(indice)]?.value ?? null);
    this.valor.set(novo);
    this.onChange(novo);
  }

  protected aoTocar(): void {
    this.onTouched();
  }
}
