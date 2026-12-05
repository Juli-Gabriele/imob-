import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Bell, CheckCheck, LucideAngularModule } from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { NotificacaoService } from '../../core/services/comunicacao.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { Notificacao } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { linkDoRecurso } from '../../shared/utils/areas';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-notificacoes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PaginationComponent,
    SkeletonComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Notificações"
        subtitulo="Avisos sobre visitas, propostas, negociações e anúncios."
      >
        <button
          appButton
          type="button"
          variante="contorno"
          tamanho="sm"
          [desabilitado]="!notificacoes.naoLidas()"
          (click)="marcarTodas()"
        >
          <lucide-icon [img]="i.CheckCheck" [size]="16" aria-hidden="true" /> Marcar todas como
          lidas
        </button>
      </app-page-header>

      <div class="abas" role="group" aria-label="Filtro">
        <button type="button" [attr.aria-pressed]="!somenteNaoLidas()" (click)="filtrar(false)">
          Todas
        </button>
        <button type="button" [attr.aria-pressed]="somenteNaoLidas()" (click)="filtrar(true)">
          Não lidas ({{ notificacoes.naoLidas() }})
        </button>
      </div>

      @if (lista.carregando()) {
        <app-skeleton variante="linha-tabela" [linhas]="6" />
      } @else if (lista.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="lista.erro()">
          <button appButton type="button" variante="contorno" (click)="lista.recarregar()">
            Tentar novamente
          </button>
        </app-empty-state>
      } @else if (lista.valor(); as p) {
        @if (p.content.length) {
          <ul class="lista card">
            @for (n of p.content; track n.id) {
              <li [class.nao-lida]="!n.lidaEm">
                <button type="button" class="item" (click)="abrir(n)">
                  <span class="icone"
                    ><lucide-icon [img]="i.Bell" [size]="18" aria-hidden="true"
                  /></span>
                  <span class="texto">
                    <strong>{{ n.titulo }}</strong>
                    @if (n.conteudo) {
                      <span class="muted">{{ n.conteudo }}</span>
                    }
                  </span>
                  <span class="data">{{ n.criadaEm | dataHora: 'relativo' }}</span>
                  @if (!n.lidaEm) {
                    <span class="ponto" aria-label="Não lida"></span>
                  }
                </button>
              </li>
            }
          </ul>
          <app-pagination
            [page]="p.page"
            [totalPages]="p.totalPages"
            [totalElements]="p.totalElements"
            [size]="p.size"
            (pageChange)="pagina.set($event)"
          />
        } @else {
          <app-empty-state
            titulo="Nenhuma notificação"
            [mensagem]="
              somenteNaoLidas()
                ? 'Você leu todas as notificações.'
                : 'Quando algo acontecer, você será avisado aqui.'
            "
          />
        }
      }
    </div>
  `,
  styles: `
    .lista {
      margin: 0;
      padding: 0;
      list-style: none;
      overflow: hidden;
    }
    .lista li + li {
      border-top: 1px solid var(--color-border);
    }
    .item {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      width: 100%;
      padding: var(--space-4);
      border: none;
      background: none;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .item:hover {
      background: var(--color-surface);
    }
    .nao-lida .item {
      background: var(--color-light);
    }
    .icone {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    .texto {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .texto .muted {
      font-size: var(--font-size-sm);
    }
    .data {
      font-size: var(--font-size-xs);
      color: var(--color-muted);
      white-space: nowrap;
    }
    .ponto {
      width: 10px;
      height: 10px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-primary);
    }
  `,
})
export class NotificacoesPage {
  protected readonly notificacoes = inject(NotificacaoService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationToastService);

  protected readonly i = { Bell, CheckCheck };
  protected readonly somenteNaoLidas = signal(false);
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (p) => this.notificacoes.listar({ unread: p.unread || undefined, page: p.page }),
    () => ({ unread: this.somenteNaoLidas(), page: this.pagina() }),
  );

  protected filtrar(naoLidas: boolean): void {
    this.somenteNaoLidas.set(naoLidas);
    this.pagina.set(0);
  }

  protected marcarTodas(): void {
    this.notificacoes.marcarTodas().subscribe({
      next: () => this.lista.recarregar(),
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }

  protected abrir(n: Notificacao): void {
    const destino = linkDoRecurso(this.auth.papelPrincipal(), n.recursoTipo, n.recursoId, n.tipo);
    const navegar = () => {
      if (destino) {
        void this.router.navigate([destino.link], { queryParams: destino.query });
      } else {
        this.lista.recarregar();
      }
    };
    if (n.lidaEm) {
      navegar();
    } else {
      this.notificacoes.marcarLida(n.id).subscribe({ next: navegar, error: navegar });
    }
  }
}
