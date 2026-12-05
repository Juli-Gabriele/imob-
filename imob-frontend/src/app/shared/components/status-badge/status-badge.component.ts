import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { rotuloStatus } from '../../models/status-labels';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge ' + rotulo().tom">{{
    texto() || rotulo().label
  }}</span>`,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      padding: 2px var(--space-2);
      border-radius: var(--radius-pill);
      font-size: var(--font-size-xs);
      font-weight: 600;
      white-space: nowrap;
    }
    .neutro {
      background: #f1f5f9;
      color: #334155;
    }
    .info {
      background: var(--color-info-soft);
      color: var(--color-primary-hover);
    }
    .sucesso {
      background: var(--color-success-soft);
      color: #166534;
    }
    .alerta {
      background: var(--color-warning-soft);
      color: #92400e;
    }
    .perigo {
      background: var(--color-danger-soft);
      color: #991b1b;
    }
  `,
})
export class StatusBadgeComponent {
  readonly status = input<string | null | undefined>(null);
  /** Substitui o rótulo padrão, mantendo a cor do status. */
  readonly texto = input<string>('');

  protected readonly rotulo = computed(() => rotuloStatus(this.status()));
}
