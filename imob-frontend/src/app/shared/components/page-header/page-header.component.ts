import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Migalha {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <header class="cabecalho">
      <div>
        @if (migalhas().length) {
          <nav aria-label="Trilha de navegação">
            <ol class="migalhas">
              @for (m of migalhas(); track m.label; let ultimo = $last) {
                <li>
                  @if (m.link && !ultimo) {
                    <a [routerLink]="m.link">{{ m.label }}</a>
                  } @else {
                    <span [attr.aria-current]="ultimo ? 'page' : null">{{ m.label }}</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <h1 class="titulo">{{ titulo() }}</h1>
        @if (subtitulo()) {
          <p class="muted subtitulo">{{ subtitulo() }}</p>
        }
      </div>
      <div class="acoes"><ng-content /></div>
    </header>
  `,
  styles: `
    .cabecalho {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-4);
      margin-bottom: var(--space-5);
    }
    .titulo {
      font-size: var(--font-size-xl);
      margin: 0;
    }
    .subtitulo {
      margin: var(--space-1) 0 0;
    }
    .migalhas {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      margin: 0 0 var(--space-2);
      padding: 0;
      list-style: none;
      font-size: var(--font-size-sm);
      color: var(--color-muted);
    }
    .migalhas li + li::before {
      content: '/';
      margin-right: var(--space-2);
      color: var(--color-border);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }
    .acoes:empty {
      display: none;
    }
    @media (min-width: 768px) {
      .titulo {
        font-size: var(--font-size-2xl);
      }
    }
  `,
})
export class PageHeaderComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>('');
  readonly migalhas = input<Migalha[]>([]);
}
