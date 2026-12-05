import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CircleAlert, Inbox, LucideAngularModule, LucideIconData, SearchX } from 'lucide-angular';

export type TipoEstadoVazio = 'vazio' | 'busca' | 'erro';

/**
 * Estado vazio ou de erro, com ação opcional projetada:
 * `<app-empty-state titulo="Nada aqui" mensagem="..."><button appButton>Tentar de novo</button></app-empty-state>`
 */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    <section class="vazio" [class.vazio--erro]="tipo() === 'erro'" [attr.role]="tipo() === 'erro' ? 'alert' : null">
      <span class="icone" aria-hidden="true">
        <lucide-icon [img]="icone()" [size]="28" />
      </span>
      <h2 class="titulo">{{ titulo() }}</h2>
      @if (mensagem()) {
        <p class="muted">{{ mensagem() }}</p>
      }
      <div class="acoes"><ng-content /></div>
    </section>
  `,
  styles: `
    .vazio {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      padding: var(--space-7) var(--space-4);
      border: 1px dashed var(--color-border); border-radius: var(--radius-card);
      background: var(--color-surface);
    }
    .icone {
      display: inline-flex; padding: var(--space-3); margin-bottom: var(--space-3);
      border-radius: 50%; background: var(--color-light); color: var(--color-primary);
    }
    .vazio--erro .icone { background: var(--color-danger-soft); color: var(--color-danger); }
    .titulo { font-size: var(--font-size-lg); margin-bottom: var(--space-2); }
    .acoes:empty { display: none; }
    .acoes { margin-top: var(--space-3); display: flex; gap: var(--space-3); flex-wrap: wrap; justify-content: center; }
  `,
})
export class EmptyStateComponent {
  readonly titulo = input.required<string>();
  readonly mensagem = input<string>('');
  readonly tipo = input<TipoEstadoVazio>('vazio');

  protected icone(): LucideIconData {
    switch (this.tipo()) {
      case 'erro':
        return CircleAlert;
      case 'busca':
        return SearchX;
      default:
        return Inbox;
    }
  }
}
