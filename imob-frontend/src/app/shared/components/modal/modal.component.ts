import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { LucideAngularModule, X } from 'lucide-angular';

let proximoId = 0;

/** Sobre o `<dialog>` nativo. Controle por `[(aberto)]`; rodapé com `<div modal-rodape>`. */
@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    <dialog
      #dialogo
      class="modal"
      [class]="'modal ' + tamanho()"
      [attr.aria-labelledby]="tituloId"
      (close)="aoFecharNativo()"
      (click)="aoClicarFundo($event)"
    >
      <div class="conteudo">
        <header class="topo">
          <h2 class="titulo" [id]="tituloId">{{ titulo() }}</h2>
          <button type="button" class="fechar" (click)="fechar()" aria-label="Fechar">
            <lucide-icon [img]="iconeFechar" [size]="20" aria-hidden="true" />
          </button>
        </header>
        <div class="corpo"><ng-content /></div>
        <footer class="rodape"><ng-content select="[modal-rodape]" /></footer>
      </div>
    </dialog>
  `,
  styles: `
    .modal {
      width: min(560px, calc(100vw - 2rem));
      max-height: calc(100dvh - 2rem);
      padding: 0;
      border: none;
      border-radius: var(--radius-card);
      box-shadow: var(--shadow-lg);
      color: var(--color-text);
    }
    .modal.lg {
      width: min(820px, calc(100vw - 2rem));
    }
    .modal.sm {
      width: min(420px, calc(100vw - 2rem));
    }
    .modal::backdrop {
      background: rgba(11, 31, 68, 0.55);
    }
    .conteudo {
      display: flex;
      flex-direction: column;
      max-height: calc(100dvh - 2rem);
    }
    .topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-5);
      border-bottom: 1px solid var(--color-border);
    }
    .titulo {
      margin: 0;
      font-size: var(--font-size-lg);
    }
    .fechar {
      display: inline-flex;
      padding: var(--space-2);
      border: none;
      background: transparent;
      border-radius: var(--radius-field);
      cursor: pointer;
      color: var(--color-muted);
    }
    .fechar:hover {
      background: var(--color-surface);
      color: var(--color-text);
    }
    .corpo {
      padding: var(--space-5);
      overflow-y: auto;
    }
    .rodape {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-5);
      border-top: 1px solid var(--color-border);
    }
    .rodape:empty {
      display: none;
    }
  `,
})
export class ModalComponent {
  readonly titulo = input.required<string>();
  readonly tamanho = input<'sm' | 'md' | 'lg'>('md');
  readonly aberto = model(false);
  readonly fechado = output<void>();

  protected readonly tituloId = `modal-titulo-${++proximoId}`;
  protected readonly iconeFechar = X;
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const el = this.dialogo().nativeElement;
      if (this.aberto() && !el.open) {
        el.showModal();
      } else if (!this.aberto() && el.open) {
        el.close();
      }
    });
  }

  fechar(): void {
    this.aberto.set(false);
  }

  protected aoFecharNativo(): void {
    if (this.aberto()) {
      this.aberto.set(false);
    }
    this.fechado.emit();
  }

  protected aoClicarFundo(evento: MouseEvent): void {
    if (evento.target === this.dialogo().nativeElement) {
      this.fechar();
    }
  }
}
