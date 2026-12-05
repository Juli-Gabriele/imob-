import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { AdminService } from '../../core/services/gestao.service';
import {
  BarChartComponent,
  BarraGrafico,
} from '../../shared/components/bar-chart/bar-chart.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { carga } from '../../shared/utils/carga';

type Mapa = Record<string, number>;

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-relatorios-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    BarChartComponent,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatCardComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Relatórios"
        subtitulo="Indicadores de imóveis, visitas, propostas, negociações e corretores."
      >
        <button
          appButton
          type="button"
          variante="contorno"
          [desabilitado]="!dados.valor()"
          (click)="exportar()"
        >
          Exportar CSV
        </button>
      </app-page-header>

      <form class="filtros-barra card" (ngSubmit)="aplicar()">
        <label for="rel-ini">De</label>
        <input
          id="rel-ini"
          class="input data"
          type="date"
          name="inicio"
          [(ngModel)]="inicioEditado"
        />
        <label for="rel-fim">até</label>
        <input id="rel-fim" class="input data" type="date" name="fim" [(ngModel)]="fimEditado" />
        <button appButton type="submit" tamanho="sm">Aplicar</button>
      </form>

      @if (dados.carregando()) {
        <app-skeleton variante="bloco" [altura]="320" />
      } @else if (dados.erro()) {
        <app-empty-state
          tipo="erro"
          titulo="Não foi possível gerar o relatório"
          [mensagem]="dados.erro()"
        >
          <button appButton type="button" variante="contorno" (click)="dados.recarregar()">
            Tentar novamente
          </button>
        </app-empty-state>
      } @else if (dados.valor(); as d) {
        <div class="grid grid--4">
          <app-stat-card rotulo="Novos clientes" [valor]="$any(d.clientes)['total'] ?? 0" />
          <app-stat-card
            rotulo="Visitas no período"
            [valor]="soma($any(d.visitas)['porStatus'])"
            tom="navy"
          />
          <app-stat-card
            rotulo="Conversão visita → proposta"
            [valor]="($any(d.visitas)['taxaVisitaParaProposta'] ?? 0) + '%'"
            tom="sucesso"
          />
          <app-stat-card rotulo="Valor negociado" [valor]="valorConcluido()" tom="alerta" />
        </div>
        <div class="grid grid--2">
          <div class="card">
            <app-bar-chart
              titulo="Imóveis por aprovação"
              [dados]="$any(d.imoveis)['porAprovacao']"
            />
          </div>
          <div class="card">
            <app-bar-chart titulo="Disponibilidade para venda" [dados]="$any(d.imoveis)['venda']" />
          </div>
          <div class="card">
            <app-bar-chart titulo="Visitas por situação" [dados]="$any(d.visitas)['porStatus']" />
          </div>
          <div class="card">
            <app-bar-chart
              titulo="Propostas por situação"
              [dados]="$any(d.propostas)['porStatus']"
            />
          </div>
          <div class="card">
            <app-bar-chart titulo="Imóveis mais vistos" [dados]="maisVistos()" />
          </div>
          <div class="card">
            <app-bar-chart titulo="Visitas por corretor" [dados]="visitasPorCorretor()" />
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .filtros-barra {
      padding: var(--space-3) var(--space-4);
    }
    .filtros-barra label {
      font-size: var(--font-size-sm);
      font-weight: 600;
    }
    .data {
      width: auto;
    }
  `,
})
export class RelatoriosPage {
  private readonly admin = inject(AdminService);

  protected inicioEditado = iso(new Date(Date.now() - 90 * 86_400_000));
  protected fimEditado = iso(new Date());
  private readonly periodo = signal({ inicio: this.inicioEditado, fim: this.fimEditado });

  protected readonly dados = carga(
    (p) =>
      forkJoin({
        imoveis: this.admin.relatorio('properties', p.inicio, p.fim),
        clientes: this.admin.relatorio('clients', p.inicio, p.fim),
        visitas: this.admin.relatorio('visits', p.inicio, p.fim),
        propostas: this.admin.relatorio('proposals', p.inicio, p.fim),
        negociacoes: this.admin.relatorio('negotiations', p.inicio, p.fim),
        corretores: this.admin.relatorio('brokers', p.inicio, p.fim),
      }),
    () => this.periodo(),
  );

  protected readonly maisVistos = computed<BarraGrafico[]>(() =>
    (
      (this.dados.valor()?.imoveis['maisVistos'] as
        { titulo: string; visualizacoes: number }[] | undefined) ?? []
    ).map((x) => ({ rotulo: x.titulo, valor: x.visualizacoes })),
  );
  protected readonly visitasPorCorretor = computed<BarraGrafico[]>(() =>
    (
      (this.dados.valor()?.visitas['porCorretor'] as
        { corretor: string; total: number }[] | undefined) ?? []
    ).map((x) => ({ rotulo: x.corretor ?? 'Sem corretor', valor: x.total })),
  );
  protected readonly valorConcluido = computed(() => {
    const n = this.dados.valor()?.negociacoes['CONCLUIDA'] as { valorTotal: number } | undefined;
    return (n?.valorTotal ?? 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    });
  });

  protected soma(m: Mapa | undefined): number {
    return Object.values(m ?? {}).reduce((s, n) => s + n, 0);
  }

  protected aplicar(): void {
    this.periodo.set({ inicio: this.inicioEditado, fim: this.fimEditado });
  }

  protected exportar(): void {
    const d = this.dados.valor();
    if (!d) {
      return;
    }
    const linhas: string[][] = [['Relatório', 'Indicador', 'Valor']];
    const adicionar = (rel: string, m: unknown) => {
      for (const [k, v] of Object.entries((m as Mapa) ?? {})) {
        linhas.push([rel, k, String(v)]);
      }
    };
    adicionar('Imóveis por aprovação', d.imoveis['porAprovacao']);
    adicionar('Visitas por situação', d.visitas['porStatus']);
    adicionar('Propostas por situação', d.propostas['porStatus']);
    adicionar('Clientes por mês', d.clientes['cadastradosPorMes']);
    const csv = linhas
      .map((l) => l.map((c) => `"${c.replaceAll('"', '""')}"`).join(';'))
      .join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-imob-${this.periodo().inicio}-a-${this.periodo().fim}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
