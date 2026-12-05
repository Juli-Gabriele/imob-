import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { CorretorService } from '../../core/services/gestao.service';
import { BarChartComponent } from '../../shared/components/bar-chart/bar-chart.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-relatorios-corretor-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BarChartComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatCardComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header titulo="Relatórios" subtitulo="Seu desempenho no atendimento." />
      @if (dados.carregando()) {
        <app-skeleton variante="bloco" [altura]="300" />
      } @else if (dados.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="dados.erro()" />
      } @else {
        <div class="grid grid--4">
          <app-stat-card rotulo="Clientes ativos" [valor]="numero('atendimentosAtivos')" />
          <app-stat-card
            rotulo="Visitas concluídas"
            [valor]="contar('visitas', 'CONCLUIDA')"
            tom="sucesso"
          />
          <app-stat-card
            rotulo="Propostas aceitas"
            [valor]="contar('propostas', 'ACEITA')"
            tom="navy"
          />
          <app-stat-card
            rotulo="Negócios fechados"
            [valor]="contar('negociacoes', 'CONCLUIDA')"
            tom="alerta"
          />
        </div>
        <div class="grid grid--3">
          <div class="card">
            <app-bar-chart titulo="Visitas por situação" [dados]="mapa('visitas')" />
          </div>
          <div class="card">
            <app-bar-chart titulo="Propostas por situação" [dados]="mapa('propostas')" />
          </div>
          <div class="card">
            <app-bar-chart titulo="Negociações por situação" [dados]="mapa('negociacoes')" />
          </div>
        </div>
        <p class="muted">
          Conversão de visitas em propostas: <strong>{{ conversao() }}%</strong>
        </p>
      }
    </div>
  `,
})
export class RelatoriosCorretorPage {
  private readonly corretor = inject(CorretorService);
  protected readonly dados = carga(() => this.corretor.indicadores());
  protected readonly conversao = computed(() => {
    const visitas = this.mapa('visitas')['CONCLUIDA'] ?? 0;
    const propostas = Object.values(this.mapa('propostas')).reduce((s, n) => s + n, 0);
    return visitas ? Math.round((propostas / visitas) * 100) : 0;
  });

  protected numero(chave: string): number {
    return Number(this.dados.valor()?.[chave] ?? 0);
  }

  protected contar(chave: string, status: string): number {
    return this.mapa(chave)[status] ?? 0;
  }

  protected mapa(chave: string): Record<string, number> {
    return (this.dados.valor()?.[chave] as Record<string, number> | undefined) ?? {};
  }
}
