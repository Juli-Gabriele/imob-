import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { rotuloStatus } from '../../models/status-labels';

export interface BarraGrafico {
  rotulo: string;
  valor: number;
}

/** Aceita uma lista ou um mapa `{ STATUS: n }`. */
@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="grafico">
      @if (titulo()) {
        <figcaption>{{ titulo() }}</figcaption>
      }
      @if (barras().length) {
        <ul>
          @for (b of barras(); track b.rotulo) {
            <li>
              <span class="rotulo">{{ b.rotulo }}</span>
              <span class="trilho" aria-hidden="true"
                ><span class="barra" [style.width.%]="(b.valor / maximo()) * 100"></span
              ></span>
              <span class="valor">{{ b.valor.toLocaleString('pt-BR') }}</span>
            </li>
          }
        </ul>
      } @else {
        <p class="muted">Sem dados no período.</p>
      }
    </figure>
  `,
  styles: `
    .grafico {
      margin: 0;
    }
    figcaption {
      margin-bottom: var(--space-3);
      font-weight: 700;
      color: var(--color-navy);
    }
    ul {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: minmax(110px, 38%) 1fr auto;
      gap: var(--space-2);
      align-items: center;
      font-size: var(--font-size-sm);
    }
    .rotulo {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .trilho {
      height: 12px;
      border-radius: var(--radius-pill);
      background: var(--color-light);
      overflow: hidden;
    }
    .barra {
      display: block;
      height: 100%;
      min-width: 4px;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--color-primary), #4f7cf0);
    }
    .valor {
      font-weight: 700;
      min-width: 2.5rem;
      text-align: right;
    }
    p {
      margin: 0;
    }
  `,
})
export class BarChartComponent {
  readonly titulo = input('');
  readonly dados = input<BarraGrafico[] | Record<string, number> | null | undefined>([]);

  protected readonly barras = computed<BarraGrafico[]>(() => {
    const d = this.dados();
    if (!d) {
      return [];
    }
    return Array.isArray(d)
      ? d
      : Object.entries(d).map(([k, v]) => ({ rotulo: rotuloStatus(k).label, valor: v }));
  });
  protected readonly maximo = computed(() => Math.max(1, ...this.barras().map((b) => b.valor)));
}
