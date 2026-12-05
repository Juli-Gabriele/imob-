import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
} from '@angular/core';

import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';

export interface ColunaTabela<T> {
  /** Identificador da coluna (e do template `appCelula`). */
  chave: string;
  titulo: string;
  /** Texto da célula quando não há template próprio. */
  valor?: (linha: T) => string | number | null | undefined;
  alinhar?: 'esquerda' | 'direita' | 'centro';
  /** Esconde a coluna em telas menores que 768px. */
  ocultarNoCelular?: boolean;
}

/** Template de célula: `<ng-template appCelula="status" let-linha>…</ng-template>`. */
@Directive({ selector: 'ng-template[appCelula]' })
export class CelulaDirective {
  readonly appCelula = input.required<string>();
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}

@Component({
  selector: 'app-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, SkeletonComponent, EmptyStateComponent],
  template: `
    @if (carregando()) {
      <app-skeleton variante="linha-tabela" [linhas]="5" />
    } @else if (erro()) {
      <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="erro()" />
    } @else if (!linhas().length) {
      <app-empty-state [titulo]="tituloVazio()" [mensagem]="mensagemVazio()">
        <ng-content select="[tabela-vazia]" />
      </app-empty-state>
    } @else {
      <div class="rolagem" role="region" [attr.aria-label]="legenda()" tabindex="0">
        <table class="table">
          <caption class="sr-only">
            {{
              legenda()
            }}
          </caption>
          <thead>
            <tr>
              @for (col of colunas(); track col.chave) {
                <th scope="col" [class]="classes(col)">{{ col.titulo }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (linha of linhas(); track rastrear()(linha, $index)) {
              <tr>
                @for (col of colunas(); track col.chave) {
                  <td [class]="classes(col)">
                    @if (templates().get(col.chave); as tpl) {
                      <ng-container *ngTemplateOutlet="tpl; context: { $implicit: linha }" />
                    } @else {
                      {{ col.valor ? (col.valor(linha) ?? '—') : '' }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .rolagem {
      overflow-x: auto;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-bg);
    }
    .table {
      min-width: 640px;
    }
    .table tr:last-child td {
      border-bottom: none;
    }
    .table tbody tr:hover {
      background: var(--color-surface);
    }
    .direita {
      text-align: right;
    }
    .centro {
      text-align: center;
    }
    @media (max-width: 767px) {
      .ocultar-celular {
        display: none;
      }
    }
  `,
})
export class DataTableComponent<T> {
  readonly colunas = input.required<ColunaTabela<T>[]>();
  readonly linhas = input.required<T[]>();
  readonly legenda = input<string>('Tabela de dados');
  readonly carregando = input(false);
  readonly erro = input<string>('');
  readonly tituloVazio = input('Nenhum registro encontrado');
  readonly mensagemVazio = input('');
  readonly rastrear = input<(linha: T, indice: number) => unknown>((_, i) => i);

  private readonly celulas = contentChildren(CelulaDirective);
  protected readonly templates = computed(
    () =>
      new Map(
        this.celulas().map((c) => [c.appCelula(), c.template as TemplateRef<{ $implicit: T }>]),
      ),
  );

  protected classes(col: ColunaTabela<T>): string {
    return [
      col.alinhar && col.alinhar !== 'esquerda' ? col.alinhar : '',
      col.ocultarNoCelular ? 'ocultar-celular' : '',
    ]
      .filter(Boolean)
      .join(' ');
  }
}
