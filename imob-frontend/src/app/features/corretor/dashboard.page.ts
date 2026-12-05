import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Building2,
  CalendarClock,
  ClipboardCheck,
  LucideAngularModule,
  Users,
} from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { CorretorService } from '../../core/services/gestao.service';
import { PropostaService, VisitaService } from '../../core/services/negocio.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';

interface IndicadoresCorretor {
  atendimentosAtivos: number;
  imoveisResponsavel: number;
  visitasPendentesDeResultado: number;
  visitas: Record<string, number>;
  propostas: Record<string, number>;
  negociacoes: Record<string, number>;
}

@Component({
  selector: 'app-corretor-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatCardComponent,
    StatusBadgeComponent,
    DataHoraPipe,
    MoedaBrlPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        [titulo]="'Olá, ' + primeiroNome() + '!'"
        subtitulo="Suas pendências e a agenda dos próximos dias."
      >
        <a appButton routerLink="/corretor/clientes">Meus clientes</a>
      </app-page-header>

      <div class="grid grid--4">
        <app-stat-card
          rotulo="Clientes ativos"
          [valor]="ind()?.atendimentosAtivos ?? '—'"
          [icone]="i.Users"
        />
        <app-stat-card
          rotulo="Imóveis sob sua responsabilidade"
          [valor]="ind()?.imoveisResponsavel ?? '—'"
          [icone]="i.Building2"
          tom="navy"
        />
        <app-stat-card
          rotulo="Visitas a confirmar"
          [valor]="solicitadas().length"
          [icone]="i.CalendarClock"
          tom="alerta"
        />
        <app-stat-card
          rotulo="Resultados pendentes"
          [valor]="ind()?.visitasPendentesDeResultado ?? '—'"
          [icone]="i.ClipboardCheck"
          tom="perigo"
          detalhe="visitas já realizadas"
        />
      </div>

      <div class="duas">
        <section class="card stack">
          <div class="titulo-secao">
            <h2 class="secao-titulo">Agenda confirmada</h2>
            <a class="link" routerLink="/corretor/agenda">Abrir agenda</a>
          </div>
          @if (visitas.carregando()) {
            <app-skeleton variante="texto" [linhas]="4" />
          } @else {
            <ul class="lista">
              @for (v of confirmadas(); track v.id) {
                <li>
                  <span class="quando">
                    <strong>{{ v.inicioConfirmado | dataHora: 'data' }}</strong>
                    {{ v.inicioConfirmado | dataHora: 'hora' }}
                  </span>
                  <span class="texto">
                    <strong>{{ v.clienteNome }}</strong>
                    <span class="muted">{{ v.imovelTitulo }}</span>
                  </span>
                </li>
              } @empty {
                <li class="muted">Nenhuma visita confirmada.</li>
              }
            </ul>
          }
        </section>

        <section class="card stack">
          <div class="titulo-secao">
            <h2 class="secao-titulo">Pedem sua ação</h2>
          </div>
          <ul class="lista">
            @for (v of solicitadas(); track v.id) {
              <li>
                <app-status-badge [status]="v.status" />
                <span class="texto">
                  <strong>Visita de {{ v.clienteNome }}</strong>
                  <span class="muted"
                    >{{ v.imovelTitulo }} · {{ v.inicioSolicitado | dataHora: 'dataHora' }}</span
                  >
                </span>
                <a appButton tamanho="sm" variante="contorno" routerLink="/corretor/agenda">Ver</a>
              </li>
            }
            @for (p of paraEncaminhar(); track p.id) {
              <li>
                <app-status-badge [status]="p.status" />
                <span class="texto">
                  <strong>Proposta de {{ p.valor | moedaBrl }}</strong>
                  <span class="muted">{{ p.clienteNome }} · {{ p.imovelTitulo }}</span>
                </span>
                <a appButton tamanho="sm" variante="contorno" routerLink="/corretor/propostas"
                  >Encaminhar</a
                >
              </li>
            }
            @if (!solicitadas().length && !paraEncaminhar().length) {
              <li class="muted">Tudo em dia por aqui.</li>
            }
          </ul>
        </section>
      </div>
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
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--color-border);
    }
    .lista li:last-child {
      border-bottom: none;
    }
    .quando {
      display: flex;
      flex-direction: column;
      width: 96px;
      flex-shrink: 0;
      font-size: var(--font-size-sm);
      color: var(--color-muted);
    }
    .quando strong {
      color: var(--color-navy);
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
export class CorretorDashboardPage {
  private readonly auth = inject(AuthService);
  private readonly corretor = inject(CorretorService);
  private readonly visitaService = inject(VisitaService);
  private readonly propostaService = inject(PropostaService);

  protected readonly i = { Building2, CalendarClock, ClipboardCheck, Users };
  protected readonly primeiroNome = computed(() => this.auth.nomeExibicao().split(' ')[0]);
  private readonly indicadores = carga(() => this.corretor.indicadores());
  protected readonly ind = computed(
    () => this.indicadores.valor() as IndicadoresCorretor | undefined,
  );
  protected readonly visitas = carga(() => this.visitaService.listar({ size: 100 }));
  private readonly propostas = carga(() => this.propostaService.listar({ size: 100 }));

  protected readonly confirmadas = computed(() =>
    (this.visitas.valor()?.content ?? [])
      .filter((v) => v.status === 'CONFIRMADA')
      .sort((a, b) => (a.inicioConfirmado ?? '').localeCompare(b.inicioConfirmado ?? ''))
      .slice(0, 6),
  );
  protected readonly solicitadas = computed(() =>
    (this.visitas.valor()?.content ?? []).filter(
      (v) =>
        v.status === 'SOLICITADA' ||
        (v.status === 'REAGENDAMENTO_SOLICITADO' && v.reagendamentoPor === v.clienteId),
    ),
  );
  protected readonly paraEncaminhar = computed(() =>
    (this.propostas.valor()?.content ?? []).filter((p) => p.status === 'ENVIADA'),
  );
}
