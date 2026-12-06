import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Building2, ClipboardList, Handshake, LucideAngularModule, Users } from 'lucide-angular';

import { AdminService } from '../../core/services/gestao.service';
import { ImovelService } from '../../core/services/imovel.service';
import { NegociacaoService } from '../../core/services/negocio.service';
import { BarChartComponent } from '../../shared/components/bar-chart/bar-chart.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { carga } from '../../shared/utils/carga';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

@Component({
  selector: 'app-admin-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    LucideAngularModule,
    BarChartComponent,
    ButtonComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatCardComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Administração"
        subtitulo="Visão geral da plataforma e itens que aguardam revisão."
      />

      <div class="grid grid--4">
        <app-stat-card
          rotulo="Usuários"
          [valor]="usuarios.valor()?.totalElements ?? '—'"
          [icone]="i.Users"
        />
        <app-stat-card
          rotulo="Imóveis aguardando aprovação"
          [valor]="pendentes.valor()?.totalElements ?? '—'"
          [icone]="i.ClipboardList"
          tom="alerta"
        />
        <app-stat-card
          rotulo="Imóveis publicados"
          [valor]="publicados()"
          [icone]="i.Building2"
          tom="sucesso"
        />
        <app-stat-card
          rotulo="Negociações em andamento"
          [valor]="negociacoes.valor()?.totalElements ?? '—'"
          [icone]="i.Handshake"
          tom="navy"
        />
      </div>

      <div class="duas">
        <section class="card stack">
          <div class="titulo-secao">
            <h2 class="secao-titulo">Fila de aprovação</h2>
            <a class="link" routerLink="/admin/imoveis">Revisar</a>
          </div>
          @if (pendentes.carregando()) {
            <app-skeleton variante="texto" [linhas]="3" />
          } @else {
            <ul class="lista">
              @for (im of pendentes.valor()?.content; track im.id) {
                <li>
                  <img [src]="im.capaUrl | foto | async" alt="" />
                  <span class="texto">
                    <strong>{{ im.titulo }}</strong>
                    <span class="muted">{{ im.bairro }}, {{ im.cidade }}</span>
                  </span>
                  <a appButton tamanho="sm" variante="contorno" routerLink="/admin/imoveis"
                    >Revisar</a
                  >
                </li>
              } @empty {
                <li class="muted">Nenhum imóvel aguardando revisão.</li>
              }
            </ul>
          }
        </section>
        <section class="card">
          @if (relatorio.carregando()) {
            <app-skeleton variante="texto" [linhas]="5" />
          } @else {
            <app-bar-chart titulo="Imóveis por situação de aprovação" [dados]="porAprovacao()" />
          }
        </section>
      </div>

      <section class="card stack">
        <div class="titulo-secao">
          <h2 class="secao-titulo">Atividade recente</h2>
          <a class="link" routerLink="/admin/auditoria">Ver auditoria</a>
        </div>
        <ul class="lista">
          @for (a of auditoria.valor()?.content; track a.id) {
            <li>
              <span class="texto">
                <strong>{{ a.acao }}</strong>
                <span class="muted">{{ a.entidade }} #{{ a.entidadeId }}</span>
              </span>
              <span class="muted">{{ a.data | dataHora: 'relativo' }}</span>
            </li>
          }
        </ul>
      </section>
    </div>
  `,
  styles: `
    .titulo-secao {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .duas {
      display: grid;
      gap: var(--space-4);
    }
    @media (min-width: 1024px) {
      .duas {
        grid-template-columns: 1fr 1fr;
      }
    }
    .lista {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista li {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      justify-content: space-between;
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--color-border);
    }
    .lista li:last-child {
      border-bottom: none;
    }
    .lista img {
      width: 64px;
      height: 48px;
      flex-shrink: 0;
      object-fit: cover;
      border-radius: 6px;
      background: var(--color-light);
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
  `,
})
export class AdminDashboardPage {
  private readonly admin = inject(AdminService);
  private readonly imoveis = inject(ImovelService);
  private readonly negociacaoService = inject(NegociacaoService);

  protected readonly i = { Building2, ClipboardList, Handshake, Users };
  protected readonly usuarios = carga(() => this.admin.usuarios({ size: 1 }));
  protected readonly pendentes = carga(() => this.imoveis.porAprovacao('PENDENTE', { size: 5 }));
  protected readonly negociacoes = carga(() =>
    this.negociacaoService.listar({ status: 'EM_ANDAMENTO', size: 1 }),
  );
  protected readonly relatorio = carga(() =>
    this.admin.relatorio('properties', '2000-01-01', '2100-01-01'),
  );
  protected readonly auditoria = carga(() => this.admin.auditoria({ size: 6 }));
  protected readonly porAprovacao = computed(
    () => (this.relatorio.valor()?.['porAprovacao'] as Record<string, number> | undefined) ?? {},
  );
  protected readonly publicados = computed(() => this.porAprovacao()['APROVADO'] ?? '—');
}
