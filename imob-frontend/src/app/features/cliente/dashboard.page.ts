import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CalendarDays, FileText, Heart, LucideAngularModule, Sparkles } from 'lucide-angular';
import { catchError, map, of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { codigoDeErro } from '../../core/http/erros';
import { ClienteService } from '../../core/services/cliente.service';
import { FavoritarService } from '../../core/services/favoritar.service';
import { PropostaService, VisitaService } from '../../core/services/negocio.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-cliente-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PropertyCardComponent,
    SkeletonComponent,
    StatCardComponent,
    StatusBadgeComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        [titulo]="'Olá, ' + primeiroNome() + '!'"
        subtitulo="Veja o que combina com você e acompanhe seus próximos passos."
      >
        <a appButton routerLink="/imoveis">Buscar imóveis</a>
      </app-page-header>

      <div class="grid grid--4">
        <app-stat-card
          rotulo="Favoritos"
          [valor]="favoritos.ids().size"
          [icone]="i.Heart"
          tom="perigo"
          detalhe="imóveis salvos"
        />
        <app-stat-card
          rotulo="Visitas ativas"
          [valor]="visitasAtivas().length"
          [icone]="i.CalendarDays"
          detalhe="solicitadas ou confirmadas"
        />
        <app-stat-card
          rotulo="Propostas"
          [valor]="propostasAndamento()"
          [icone]="i.FileText"
          tom="alerta"
          detalhe="em andamento"
        />
        <app-stat-card
          rotulo="Compatíveis"
          [valor]="totalCompativeis()"
          [icone]="i.Sparkles"
          tom="sucesso"
          detalhe="com nota acima de 70"
        />
      </div>

      <section class="stack">
        <div class="titulo-secao">
          <h2 class="secao-titulo">Mais compatíveis com você</h2>
          <a class="link" routerLink="/cliente/compativeis">Ver todos</a>
        </div>
        @if (recomendacoes.carregando()) {
          <div class="grid grid--3">
            @for (n of [1, 2, 3]; track n) {
              <app-skeleton variante="card" />
            }
          </div>
        } @else if (semPreferencias()) {
          <app-empty-state
            titulo="Conte o que você procura"
            mensagem="Cadastre suas preferências para receber uma nota de compatibilidade em cada imóvel."
          >
            <a appButton routerLink="/cliente/preferencias">Cadastrar preferências</a>
          </app-empty-state>
        } @else {
          <div class="grid grid--3">
            @for (r of topRecomendacoes(); track r.imovel.id) {
              <app-property-card
                [imovel]="r.imovel"
                [selo]="r.nota + '% compatível'"
                [favorito]="favoritos.ids().has(r.imovel.id)"
                (favoritar)="favoritos.alternar($event)"
              />
            } @empty {
              <app-empty-state
                tipo="busca"
                titulo="Nenhum imóvel compatível ainda"
                mensagem="Tente ampliar a faixa de preço ou as regiões nas preferências."
              />
            }
          </div>
        }
      </section>

      <section class="card stack">
        <div class="titulo-secao">
          <h2 class="secao-titulo">Próximas visitas</h2>
          <a class="link" routerLink="/cliente/visitas">Ver todas</a>
        </div>
        @if (visitas.carregando()) {
          <app-skeleton variante="texto" [linhas]="3" />
        } @else {
          <ul class="visitas">
            @for (v of visitasAtivas(); track v.id) {
              <li>
                <span class="data">
                  <strong>{{ v.inicioConfirmado ?? v.inicioSolicitado | dataHora: 'data' }}</strong>
                  {{ v.inicioConfirmado ?? v.inicioSolicitado | dataHora: 'hora' }}
                </span>
                <a class="link" [routerLink]="['/imoveis', v.imovelId]">{{ v.imovelTitulo }}</a>
                <app-status-badge [status]="v.status" />
              </li>
            } @empty {
              <li class="muted">Nenhuma visita agendada.</li>
            }
          </ul>
        }
      </section>
    </div>
  `,
  styles: `
    .titulo-secao {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
    }
    .visitas {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .visitas li {
      display: grid;
      grid-template-columns: 120px 1fr auto;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--color-border);
    }
    .visitas li:last-child {
      border-bottom: none;
    }
    .data {
      display: flex;
      flex-direction: column;
      font-size: var(--font-size-sm);
      color: var(--color-muted);
    }
    .data strong {
      color: var(--color-navy);
    }
  `,
})
export class ClienteDashboardPage {
  private readonly auth = inject(AuthService);
  private readonly cliente = inject(ClienteService);
  protected readonly favoritos = inject(FavoritarService);
  private readonly visitaService = inject(VisitaService);
  private readonly propostaService = inject(PropostaService);

  protected readonly i = { CalendarDays, FileText, Heart, Sparkles };
  protected readonly primeiroNome = computed(() => this.auth.nomeExibicao().split(' ')[0]);

  protected readonly recomendacoes = carga(() =>
    this.cliente.recomendacoes({ size: 50 }).pipe(
      map((p) => ({ itens: p.content, semPreferencias: false })),
      catchError((e: unknown) => {
        if (codigoDeErro(e) === 'PREFERENCIAS_NAO_CADASTRADAS') {
          return of({ itens: [], semPreferencias: true });
        }
        throw e;
      }),
    ),
  );
  protected readonly semPreferencias = computed(
    () => this.recomendacoes.valor()?.semPreferencias ?? false,
  );
  protected readonly topRecomendacoes = computed(() =>
    (this.recomendacoes.valor()?.itens ?? []).slice(0, 3),
  );
  protected readonly totalCompativeis = computed(
    () => (this.recomendacoes.valor()?.itens ?? []).filter((r) => r.nota >= 70).length,
  );

  protected readonly visitas = carga(() => this.visitaService.listar({ size: 50 }));
  protected readonly visitasAtivas = computed(() =>
    (this.visitas.valor()?.content ?? [])
      .filter((v) => ['SOLICITADA', 'CONFIRMADA', 'REAGENDAMENTO_SOLICITADO'].includes(v.status))
      .slice(0, 5),
  );
  private readonly propostas = carga(() => this.propostaService.listar({ size: 100 }));
  protected readonly propostasAndamento = computed(
    () =>
      (this.propostas.valor()?.content ?? []).filter((p) =>
        ['ENVIADA', 'EM_ANALISE', 'SUSPENSA'].includes(p.status),
      ).length,
  );
}
