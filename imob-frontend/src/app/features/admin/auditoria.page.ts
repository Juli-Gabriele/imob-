import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { AdminService, RegistroAuditoria } from '../../core/services/gestao.service';
import {
  CelulaDirective,
  ColunaTabela,
  DataTableComponent,
} from '../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-auditoria-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CelulaDirective,
    DataTableComponent,
    PageHeaderComponent,
    PaginationComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Auditoria"
        subtitulo="Quem fez o quê e quando. Os registros não podem ser alterados."
      />
      <div class="filtros-barra">
        <label class="sr-only" for="au-entidade">Entidade</label>
        <select
          id="au-entidade"
          class="native-select curto"
          [value]="entidade()"
          (change)="filtrar($any($event.target).value)"
        >
          <option value="">Todas as entidades</option>
          <option value="imovel">Imóveis</option>
          <option value="usuario">Usuários</option>
          <option value="proprietario">Proprietários</option>
          <option value="proposta">Propostas</option>
          <option value="negociacao">Negociações</option>
        </select>
      </div>
      <app-data-table
        [colunas]="colunas"
        [linhas]="lista.valor()?.content ?? []"
        legenda="Registros de auditoria"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhum registro"
        [rastrear]="rastrear"
      >
        <ng-template appCelula="data" let-a>{{ a.data | dataHora: 'dataHora' }}</ng-template>
        <ng-template appCelula="acao" let-a
          ><code>{{ a.acao }}</code></ng-template
        >
        <ng-template appCelula="dados" let-a
          ><span class="dados">{{ a.dadosJson ?? '—' }}</span></ng-template
        >
      </app-data-table>
      @if (lista.valor(); as p) {
        <app-pagination
          [page]="p.page"
          [totalPages]="p.totalPages"
          [totalElements]="p.totalElements"
          [size]="p.size"
          (pageChange)="pagina.set($event)"
        />
      }
    </div>
  `,
  styles: `
    .curto {
      width: auto;
      min-width: 220px;
    }
    code {
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--color-light);
      color: var(--color-navy);
      font-size: var(--font-size-xs);
    }
    .dados {
      font-family: ui-monospace, monospace;
      font-size: var(--font-size-xs);
      color: var(--color-muted);
      word-break: break-all;
    }
  `,
})
export class AuditoriaPage {
  private readonly admin = inject(AdminService);
  protected readonly entidade = signal('');
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (p) => this.admin.auditoria({ entidade: p.e || undefined, page: p.page }),
    () => ({ e: this.entidade(), page: this.pagina() }),
  );
  protected readonly colunas: ColunaTabela<RegistroAuditoria>[] = [
    { chave: 'data', titulo: 'Data' },
    { chave: 'acao', titulo: 'Ação' },
    { chave: 'entidade', titulo: 'Entidade', valor: (a) => `${a.entidade} #${a.entidadeId ?? ''}` },
    {
      chave: 'autor',
      titulo: 'Autor',
      valor: (a) => (a.autorId ? `Usuário #${a.autorId}` : 'Sistema'),
      ocultarNoCelular: true,
    },
    { chave: 'dados', titulo: 'Detalhes', ocultarNoCelular: true },
    { chave: 'ip', titulo: 'IP', valor: (a) => a.ip, ocultarNoCelular: true },
  ];
  protected readonly rastrear = (a: RegistroAuditoria) => a.id;

  protected filtrar(e: string): void {
    this.entidade.set(e);
    this.pagina.set(0);
  }
}
