import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  CircleAlert,
  CircleCheck,
  Info,
  LucideAngularModule,
  LucideIconData,
  TriangleAlert,
  X,
} from 'lucide-angular';

import {
  NotificationToastService,
  TipoToast,
} from '../../../core/services/notification-toast.service';

const ICONES: Record<TipoToast, LucideIconData> = {
  sucesso: CircleCheck,
  erro: CircleAlert,
  info: Info,
  alerta: TriangleAlert,
};

@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    <div class="area" aria-live="polite" aria-relevant="additions">
      @for (t of toasts(); track t.id) {
        <div
          class="toast"
          [class]="'toast ' + t.tipo"
          [attr.role]="t.tipo === 'erro' ? 'alert' : 'status'"
        >
          <lucide-icon class="icone" [img]="icones[t.tipo]" [size]="20" aria-hidden="true" />
          <div class="texto">
            @if (t.titulo) {
              <strong>{{ t.titulo }}</strong>
            }
            <span>{{ t.mensagem }}</span>
          </div>
          <button type="button" class="fechar" (click)="fechar(t.id)" aria-label="Fechar aviso">
            <lucide-icon [img]="iconeFechar" [size]="16" aria-hidden="true" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .area {
      position: fixed;
      z-index: 1100;
      right: var(--space-4);
      bottom: var(--space-4);
      left: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      pointer-events: none;
    }
    @media (min-width: 576px) {
      .area {
        left: auto;
        width: 380px;
      }
    }
    .toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-field);
      background: var(--color-bg);
      border-left: 4px solid;
      box-shadow: var(--shadow-lg);
      animation: entrar 180ms ease-out;
    }
    .sucesso {
      border-color: var(--color-success);
    }
    .sucesso .icone {
      color: var(--color-success);
    }
    .erro {
      border-color: var(--color-danger);
    }
    .erro .icone {
      color: var(--color-danger);
    }
    .info {
      border-color: var(--color-primary);
    }
    .info .icone {
      color: var(--color-primary);
    }
    .alerta {
      border-color: var(--color-warning);
    }
    .alerta .icone {
      color: var(--color-warning);
    }
    .icone {
      flex-shrink: 0;
      margin-top: 2px;
    }
    .texto {
      display: flex;
      flex-direction: column;
      flex: 1;
      font-size: var(--font-size-sm);
    }
    .fechar {
      display: inline-flex;
      padding: var(--space-1);
      border: none;
      background: transparent;
      color: var(--color-muted);
      cursor: pointer;
      border-radius: 4px;
    }
    @keyframes entrar {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
  `,
})
export class ToastComponent {
  private readonly servico = inject(NotificationToastService);
  protected readonly toasts = this.servico.toasts;
  protected readonly icones = ICONES;
  protected readonly iconeFechar = X;

  protected fechar(id: number): void {
    this.servico.fechar(id);
  }
}
