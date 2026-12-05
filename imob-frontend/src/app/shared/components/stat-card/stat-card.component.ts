import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideAngularModule, LucideIconData } from 'lucide-angular';

export type TomStatCard = 'primario' | 'sucesso' | 'alerta' | 'perigo' | 'navy';

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    <article class="stat card" [class]="'stat card ' + tom()">
      @if (icone(); as img) {
        <span class="icone" aria-hidden="true"><lucide-icon [img]="img" [size]="22" /></span>
      }
      <div>
        <p class="rotulo">{{ rotulo() }}</p>
        <p class="valor">{{ valor() }}</p>
        @if (detalhe()) {
          <p class="detalhe muted">{{ detalhe() }}</p>
        }
      </div>
    </article>
  `,
  styles: `
    .stat {
      display: flex;
      align-items: flex-start;
      gap: var(--space-4);
      padding: var(--space-4) var(--space-5);
    }
    .icone {
      display: inline-flex;
      flex-shrink: 0;
      padding: var(--space-3);
      border-radius: var(--radius-field);
    }
    .rotulo {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--color-muted);
      font-weight: 500;
    }
    .valor {
      margin: 0;
      font-size: var(--font-size-2xl);
      font-weight: 700;
      color: var(--color-navy);
      line-height: 1.2;
    }
    .detalhe {
      margin: var(--space-1) 0 0;
      font-size: var(--font-size-xs);
    }
    .primario .icone {
      background: var(--color-light);
      color: var(--color-primary);
    }
    .sucesso .icone {
      background: var(--color-success-soft);
      color: var(--color-success);
    }
    .alerta .icone {
      background: var(--color-warning-soft);
      color: var(--color-warning);
    }
    .perigo .icone {
      background: var(--color-danger-soft);
      color: var(--color-danger);
    }
    .navy .icone {
      background: var(--color-navy);
      color: var(--color-on-dark);
    }
  `,
})
export class StatCardComponent {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly detalhe = input<string>('');
  readonly icone = input<LucideIconData | null>(null);
  readonly tom = input<TomStatCard>('primario');
}
