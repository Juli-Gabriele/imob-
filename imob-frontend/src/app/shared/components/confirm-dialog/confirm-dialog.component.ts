import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';

import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ButtonComponent } from '../button/button.component';
import { ModalComponent } from '../modal/modal.component';

/**
 * Diálogo de confirmação global, controlado pelo `ConfirmDialogService`.
 * Fica uma vez no componente raiz.
 */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent, ButtonComponent],
  template: `
    @if (pedido(); as p) {
      <app-modal [titulo]="p.titulo" tamanho="sm" [aberto]="true" (fechado)="cancelar()">
        <p>{{ p.mensagem }}</p>
        @if (p.pedirJustificativa) {
          <label class="rotulo" for="confirm-justificativa">{{ p.rotuloJustificativa ?? 'Justificativa' }}</label>
          <textarea
            id="confirm-justificativa"
            class="textarea"
            [value]="justificativa()"
            (input)="justificativa.set($any($event.target).value)"
            maxlength="1000"
            aria-required="true"
          ></textarea>
        }
        <div modal-rodape>
          <button appButton type="button" variante="fantasma" (click)="cancelar()">{{ p.textoCancelar ?? 'Cancelar' }}</button>
          <button
            appButton
            type="button"
            [variante]="p.perigo ? 'perigo' : 'primario'"
            [desabilitado]="!podeConfirmar()"
            (click)="confirmar()"
          >
            {{ p.textoConfirmar ?? 'Confirmar' }}
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: `
    .rotulo { display: block; margin: var(--space-3) 0 var(--space-1); font-size: var(--font-size-sm); font-weight: 600; }
  `,
})
export class ConfirmDialogComponent {
  private readonly servico = inject(ConfirmDialogService);
  protected readonly pedido = this.servico.pedido;
  protected readonly justificativa = signal('');
  protected readonly podeConfirmar = computed(
    () => !this.pedido()?.pedirJustificativa || this.justificativa().trim().length > 0,
  );

  constructor() {
    effect(() => {
      if (this.pedido()) {
        this.justificativa.set('');
      }
    });
  }

  protected confirmar(): void {
    const texto = this.justificativa().trim();
    this.servico.responder({ confirmado: true, justificativa: texto || undefined });
  }

  protected cancelar(): void {
    if (this.pedido()) {
      this.servico.responder({ confirmado: false });
    }
  }
}
