import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';

/** `page` começa em 0, como no backend. */
@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    @if (totalPages() > 1) {
      <nav class="paginacao" aria-label="Paginação">
        <p class="resumo muted">{{ resumo() }}</p>
        <ul>
          <li>
            <button
              type="button"
              class="pag"
              [disabled]="page() === 0"
              (click)="ir(page() - 1)"
              aria-label="Página anterior"
            >
              <lucide-icon [img]="iconeAnterior" [size]="16" aria-hidden="true" />
            </button>
          </li>
          @for (item of itens(); track $index) {
            <li>
              @if (item === null) {
                <span class="reticencias" aria-hidden="true">…</span>
              } @else {
                <button
                  type="button"
                  class="pag"
                  [class.atual]="item === page()"
                  [attr.aria-current]="item === page() ? 'page' : null"
                  [attr.aria-label]="'Página ' + (item + 1)"
                  (click)="ir(item)"
                >
                  {{ item + 1 }}
                </button>
              }
            </li>
          }
          <li>
            <button
              type="button"
              class="pag"
              [disabled]="page() >= totalPages() - 1"
              (click)="ir(page() + 1)"
              aria-label="Próxima página"
            >
              <lucide-icon [img]="iconeProximo" [size]="16" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </nav>
    }
  `,
  styles: `
    .paginacao {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      margin-top: var(--space-5);
    }
    .resumo {
      margin: 0;
      font-size: var(--font-size-sm);
    }
    ul {
      display: flex;
      gap: var(--space-1);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .pag {
      min-width: 40px;
      height: 40px;
      padding: 0 var(--space-2);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-field);
      background: var(--color-bg);
      cursor: pointer;
      font-weight: 500;
    }
    .pag:hover:not(:disabled) {
      border-color: var(--color-primary);
      color: var(--color-primary);
    }
    .pag:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .pag.atual {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-on-dark);
    }
    .reticencias {
      display: inline-flex;
      align-items: center;
      height: 40px;
      padding: 0 var(--space-1);
      color: var(--color-muted);
    }
  `,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly totalElements = input(0);
  readonly size = input(12);
  readonly pageChange = output<number>();

  protected readonly iconeAnterior = ChevronLeft;
  protected readonly iconeProximo = ChevronRight;

  protected readonly resumo = computed(() => {
    const total = this.totalElements();
    if (!total) {
      return '';
    }
    const inicio = this.page() * this.size() + 1;
    const fim = Math.min(total, inicio + this.size() - 1);
    return `${inicio}–${fim} de ${total}`;
  });

  /** Números das páginas a exibir (0-based); `null` representa reticências. */
  protected readonly itens = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const atual = this.page();
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i);
    }
    const inicio = Math.max(1, Math.min(atual - 1, total - 4));
    const fim = Math.min(total - 2, Math.max(atual + 1, 3));
    const meio = Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
    return [
      0,
      ...(inicio > 1 ? [null] : []),
      ...meio,
      ...(fim < total - 2 ? [null] : []),
      total - 1,
    ];
  });

  protected ir(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPages() && pagina !== this.page()) {
      this.pageChange.emit(pagina);
    }
  }
}
