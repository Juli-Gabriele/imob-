import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Building2,
  CalendarDays,
  Clock,
  FileText,
  LucideAngularModule,
  Plus,
} from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { ImovelService } from '../../core/services/imovel.service';
import { PropostaService, VisitaService } from '../../core/services/negocio.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

@Component({
  selector: 'app-proprietario-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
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
        subtitulo="Acompanhe seus anúncios e responda os interessados."
      >
        <a appButton routerLink="/proprietario/imoveis/novo"
          ><lucide-icon [img]="i.Plus" [size]="18" aria-hidden="true" /> Cadastrar imóvel</a
        >
      </app-page-header>

      @if (verificacao() === 'NAO_VERIFICADO') {
        <p class="alerta-info" role="status">
          Seu cadastro ainda está em verificação. Você já pode cadastrar imóveis; eles serão
          publicados depois que a equipe confirmar seus dados.
        </p>
      }

      <div class="grid grid--4">
        <app-stat-card
          rotulo="Publicados"
          [valor]="contar('APROVADO')"
          [icone]="i.Building2"
          tom="sucesso"
          detalhe="anúncios no ar"
        />
        <app-stat-card
          rotulo="Em análise"
          [valor]="contar('PENDENTE')"
          [icone]="i.Clock"
          tom="alerta"
          detalhe="aguardando aprovação"
        />
        <app-stat-card
          rotulo="Visitas"
          [valor]="visitasAtivas().length"
          [icone]="i.CalendarDays"
          detalhe="agendadas ou solicitadas"
        />
        <app-stat-card
          rotulo="Propostas"
          [valor]="propostasPendentes().length"
          [icone]="i.FileText"
          tom="navy"
          detalhe="aguardando sua resposta"
        />
      </div>

      <div class="duas">
        <section class="card stack">
          <div class="titulo-secao">
            <h2 class="secao-titulo">Propostas para responder</h2>
            <a class="link" routerLink="/proprietario/propostas">Ver todas</a>
          </div>
          @if (propostas.carregando()) {
            <app-skeleton variante="texto" [linhas]="3" />
          } @else {
            <ul class="lista">
              @for (p of propostasPendentes(); track p.id) {
                <li>
                  <div>
                    <strong>{{ p.valor | moedaBrl }}</strong>
                    <span class="muted">{{ p.imovelTitulo }} · {{ p.clienteNome }}</span>
                  </div>
                  <a appButton tamanho="sm" variante="contorno" routerLink="/proprietario/propostas"
                    >Responder</a
                  >
                </li>
              } @empty {
                <li class="muted">Nenhuma proposta aguardando você.</li>
              }
            </ul>
          }
        </section>

        <section class="card stack">
          <div class="titulo-secao">
            <h2 class="secao-titulo">Próximas visitas</h2>
            <a class="link" routerLink="/proprietario/visitas">Ver todas</a>
          </div>
          @if (visitas.carregando()) {
            <app-skeleton variante="texto" [linhas]="3" />
          } @else {
            <ul class="lista">
              @for (v of visitasAtivas(); track v.id) {
                <li>
                  <div>
                    <strong>{{
                      v.inicioConfirmado ?? v.inicioSolicitado | dataHora: 'dataHora'
                    }}</strong>
                    <span class="muted">{{ v.imovelTitulo }}</span>
                  </div>
                  <app-status-badge [status]="v.status" />
                </li>
              } @empty {
                <li class="muted">Nenhuma visita agendada.</li>
              }
            </ul>
          }
        </section>
      </div>

      <section class="card stack">
        <div class="titulo-secao">
          <h2 class="secao-titulo">Meus imóveis</h2>
          <a class="link" routerLink="/proprietario/imoveis">Gerenciar</a>
        </div>
        @if (imoveis.carregando()) {
          <app-skeleton variante="texto" [linhas]="4" />
        } @else if (!imoveis.valor()?.content?.length) {
          <app-empty-state
            titulo="Você ainda não cadastrou imóveis"
            mensagem="Cadastre o primeiro e envie para aprovação."
          >
            <a appButton routerLink="/proprietario/imoveis/novo">Cadastrar imóvel</a>
          </app-empty-state>
        } @else {
          <ul class="imoveis">
            @for (im of imoveis.valor()?.content?.slice(0, 5); track im.id) {
              <li>
                <img [src]="im.capaUrl | foto | async" alt="" />
                <div class="texto">
                  <strong>{{ im.titulo }}</strong>
                  <span class="muted">{{ im.bairro }}, {{ im.cidade }}</span>
                </div>
                <app-status-badge [status]="im.statusAprovacao" />
              </li>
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
    .lista,
    .imoveis {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista li,
    .imoveis li {
      display: flex;
      gap: var(--space-3);
      justify-content: space-between;
      align-items: center;
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--color-border);
    }
    .lista li:last-child,
    .imoveis li:last-child {
      border-bottom: none;
    }
    .lista div,
    .texto {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .lista .muted,
    .texto .muted {
      font-size: var(--font-size-sm);
    }
    .imoveis img {
      width: 64px;
      height: 48px;
      flex-shrink: 0;
      object-fit: cover;
      border-radius: 6px;
      background: var(--color-light);
    }
    .texto {
      flex: 1;
    }
  `,
})
export class ProprietarioDashboardPage {
  private readonly auth = inject(AuthService);
  private readonly imovelService = inject(ImovelService);
  private readonly visitaService = inject(VisitaService);
  private readonly propostaService = inject(PropostaService);

  protected readonly i = { Building2, CalendarDays, Clock, FileText, Plus };
  protected readonly primeiroNome = computed(() => this.auth.nomeExibicao().split(' ')[0]);
  protected readonly verificacao = computed(() => this.auth.usuario()?.proprietario?.verificacao);

  protected readonly imoveis = carga(() => this.imovelService.doProprietario({ size: 100 }));
  protected readonly visitas = carga(() => this.visitaService.listar({ size: 50 }));
  protected readonly propostas = carga(() => this.propostaService.listar({ size: 100 }));

  protected readonly visitasAtivas = computed(() =>
    (this.visitas.valor()?.content ?? [])
      .filter((v) => ['SOLICITADA', 'CONFIRMADA', 'REAGENDAMENTO_SOLICITADO'].includes(v.status))
      .slice(0, 5),
  );
  protected readonly propostasPendentes = computed(() =>
    (this.propostas.valor()?.content ?? [])
      .filter((p) => p.status === 'EM_ANALISE' && p.autor === 'CLIENTE')
      .slice(0, 5),
  );

  protected contar(status: string): number {
    return (this.imoveis.valor()?.content ?? []).filter((i) => i.statusAprovacao === status).length;
  }
}
