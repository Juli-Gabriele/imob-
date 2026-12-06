import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MessageCircle, Plus } from 'lucide-angular';
import { Observable, of } from 'rxjs';

import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { ImovelService, IndicadoresImovel } from '../../core/services/imovel.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import {
  CelulaDirective,
  ColunaTabela,
  DataTableComponent,
} from '../../shared/components/data-table/data-table.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Finalidade, ImovelResumo } from '../../shared/models';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { StatusLabelPipe } from '../../shared/pipes/status-label.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

@Component({
  selector: 'app-meus-imoveis-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    ModalComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    MoedaBrlPipe,
    StatusLabelPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Meus imóveis"
        subtitulo="Cadastre, edite e acompanhe o desempenho dos seus anúncios."
      >
        <a appButton routerLink="/proprietario/imoveis/novo"
          ><lucide-icon [img]="iconeMais" [size]="18" aria-hidden="true" /> Cadastrar imóvel</a
        >
      </app-page-header>

      <app-data-table
        [colunas]="colunas"
        [linhas]="lista.valor()?.content ?? []"
        legenda="Meus imóveis"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhum imóvel cadastrado"
        mensagemVazio="Cadastre seu primeiro imóvel para começar."
        [rastrear]="rastrear"
      >
        <a tabela-vazia appButton routerLink="/proprietario/imoveis/novo">Cadastrar imóvel</a>
        <ng-template appCelula="imovel" let-im>
          <div class="imovel">
            <img [src]="im.capaUrl | foto | async" alt="" />
            <div>
              <strong>{{ im.titulo }}</strong>
              <span class="sub">{{ im.bairro }}, {{ im.cidade }} · {{ im.tipo }}</span>
            </div>
          </div>
        </ng-template>
        <ng-template appCelula="preco" let-im>
          @if (im.venda) {
            <span class="sub"
              >Venda <strong>{{ im.precoVenda | moedaBrl: true }}</strong></span
            >
          }
          @if (im.aluguel) {
            <span class="sub"
              >Aluguel <strong>{{ im.valorAluguel | moedaBrl: true }}</strong></span
            >
          }
        </ng-template>
        <ng-template appCelula="status" let-im>
          <app-status-badge [status]="im.statusAprovacao" />
          @if (im.statusAprovacao === 'APROVADO') {
            @if (im.venda) {
              <span class="sub">Venda: {{ im.dispVenda | statusLabel }}</span>
            }
            @if (im.aluguel) {
              <span class="sub">Aluguel: {{ im.dispAluguel | statusLabel }}</span>
            }
          }
        </ng-template>
        <ng-template appCelula="acoes" let-im>
          <div class="acoes-linha">
            @if (im.statusAprovacao !== 'PENDENTE') {
              <a
                appButton
                tamanho="sm"
                variante="contorno"
                [routerLink]="['/proprietario/imoveis', im.id, 'editar']"
                >Editar</a
              >
            }
            @if (['RASCUNHO', 'REJEITADO', 'RETIRADO'].includes(im.statusAprovacao)) {
              <button appButton type="button" tamanho="sm" (click)="submeter(im)">
                Enviar para aprovação
              </button>
            }
            @if (im.statusAprovacao === 'APROVADO') {
              @for (f of finalidadesDe(im); track f) {
                <button
                  appButton
                  type="button"
                  tamanho="sm"
                  variante="fantasma"
                  (click)="alternarDisponibilidade(im, f)"
                >
                  {{ disponivel(im, f) ? 'Pausar' : 'Reativar' }}
                  {{ f === 'VENDA' ? 'venda' : 'aluguel' }}
                </button>
              }
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="fantasma"
                (click)="verIndicadores(im)"
              >
                Indicadores
              </button>
              <a appButton tamanho="sm" variante="fantasma" [routerLink]="['/imoveis', im.id]"
                >Ver anúncio</a
              >
              <button appButton type="button" tamanho="sm" variante="perigo" (click)="retirar(im)">
                Retirar
              </button>
            }
            <button
              appButton
              type="button"
              tamanho="sm"
              variante="secundario"
              [carregando]="contatando() === im.id"
              aria-label="Conversar com corretor pelo WhatsApp"
              (click)="conversarComCorretor(im)"
            >
              <lucide-icon [img]="iconeWhatsapp" [size]="16" aria-hidden="true" /> Conversar com
              corretor
            </button>
          </div>
        </ng-template>
      </app-data-table>
    </div>

    <app-modal
      [titulo]="'Indicadores: ' + (selecionado()?.titulo ?? '')"
      [(aberto)]="indicadoresAbertos"
    >
      @if (indicadores.carregando()) {
        <app-skeleton variante="texto" [linhas]="4" />
      } @else if (indicadores.valor(); as ind) {
        <div class="indicadores">
          <div>
            <strong>{{ ind.visualizacoes }}</strong
            ><span>visualizações</span>
          </div>
          <div>
            <strong>{{ ind.favoritos }}</strong
            ><span>favoritos</span>
          </div>
          <div>
            <strong>{{ total(ind.visitas) }}</strong
            ><span>visitas</span>
          </div>
          <div>
            <strong>{{ total(ind.propostas) }}</strong
            ><span>propostas</span>
          </div>
        </div>
        <h3 class="secao-titulo">Visitas por situação</h3>
        <ul class="por-status">
          @for (e of entradas(ind.visitas); track e[0]) {
            <li><app-status-badge [status]="e[0]" /> {{ e[1] }}</li>
          } @empty {
            <li class="muted">Nenhuma visita ainda.</li>
          }
        </ul>
        <h3 class="secao-titulo">Propostas por situação</h3>
        <ul class="por-status">
          @for (e of entradas(ind.propostas); track e[0]) {
            <li><app-status-badge [status]="e[0]" /> {{ e[1] }}</li>
          } @empty {
            <li class="muted">Nenhuma proposta ainda.</li>
          }
        </ul>
      }
    </app-modal>
  `,
  styles: `
    .imovel {
      display: flex;
      gap: var(--space-3);
      align-items: center;
    }
    .imovel img {
      width: 72px;
      height: 54px;
      flex-shrink: 0;
      object-fit: cover;
      border-radius: 6px;
      background: var(--color-light);
    }
    .imovel div {
      display: flex;
      flex-direction: column;
    }
    .indicadores {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--space-3);
      margin-bottom: var(--space-4);
    }
    .indicadores div {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: var(--space-3);
      border-radius: var(--radius-field);
      background: var(--color-light);
    }
    .indicadores strong {
      font-size: var(--font-size-2xl);
      color: var(--color-primary);
    }
    .indicadores span {
      font-size: var(--font-size-xs);
      color: var(--color-muted);
    }
    .por-status {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin: var(--space-2) 0 var(--space-4);
      padding: 0;
      list-style: none;
    }
  `,
})
export class MeusImoveisPage {
  private readonly imoveis = inject(ImovelService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly whatsapp = inject(WhatsappService);

  protected readonly iconeMais = Plus;
  protected readonly iconeWhatsapp = MessageCircle;
  protected readonly contatando = signal<number | null>(null);
  protected readonly lista = carga(() => this.imoveis.doProprietario({ size: 100 }));
  protected readonly colunas: ColunaTabela<ImovelResumo>[] = [
    { chave: 'imovel', titulo: 'Imóvel' },
    { chave: 'preco', titulo: 'Valores', ocultarNoCelular: true },
    { chave: 'status', titulo: 'Situação' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ];
  protected readonly rastrear = (i: ImovelResumo) => i.id;

  protected readonly indicadoresAbertos = signal(false);
  protected readonly selecionado = signal<ImovelResumo | null>(null);
  protected readonly indicadores = carga<IndicadoresImovel | undefined, number | null>(
    (id) => (id ? this.imoveis.indicadores(id) : of(undefined)),
    () => this.selecionado()?.id ?? null,
  );

  protected finalidadesDe(im: ImovelResumo): Finalidade[] {
    return [
      ...(im.venda ? (['VENDA'] as const) : []),
      ...(im.aluguel ? (['ALUGUEL'] as const) : []),
    ];
  }

  protected disponivel(im: ImovelResumo, f: Finalidade): boolean {
    return (f === 'VENDA' ? im.dispVenda : im.dispAluguel) === 'DISPONIVEL';
  }

  protected total(r: Record<string, number>): number {
    return Object.values(r).reduce((s, n) => s + n, 0);
  }

  protected entradas(r: Record<string, number>): [string, number][] {
    return Object.entries(r);
  }

  private executar(acao: Observable<unknown>, mensagem: string): void {
    executarAcao(acao, this.toast, mensagem, { aoConcluir: () => this.lista.recarregar() });
  }

  protected submeter(im: ImovelResumo): void {
    this.executar(
      this.imoveis.submeter(im.id),
      'Imóvel enviado para aprovação. Avisaremos quando for revisado.',
    );
  }

  protected async retirar(im: ImovelResumo): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Retirar anúncio',
      mensagem: `"${im.titulo}" deixa de aparecer na busca. Você pode enviá-lo para aprovação de novo depois.`,
      textoConfirmar: 'Retirar anúncio',
      perigo: true,
    });
    if (r.confirmado) {
      this.executar(this.imoveis.retirar(im.id), 'Anúncio retirado de publicação.');
    }
  }

  protected alternarDisponibilidade(im: ImovelResumo, finalidade: Finalidade): void {
    const atual = finalidade === 'VENDA' ? im.dispVenda : im.dispAluguel;
    if (atual !== 'DISPONIVEL' && atual !== 'INDISPONIVEL') {
      this.toast.alerta(
        'Este imóvel está em negociação ou já foi fechado; a disponibilidade não pode ser alterada.',
      );
      return;
    }
    const status = atual === 'DISPONIVEL' ? 'INDISPONIVEL' : 'DISPONIVEL';
    this.executar(
      this.imoveis.mudarDisponibilidade(im.id, { finalidade, status }),
      status === 'DISPONIVEL' ? 'Anúncio reativado.' : 'Anúncio pausado.',
    );
  }

  protected async conversarComCorretor(im: ImovelResumo): Promise<void> {
    this.contatando.set(im.id);
    await this.whatsapp.conversar(this.imoveis.contatoCorretor(im.id), 'CORRETOR');
    this.contatando.set(null);
  }

  protected verIndicadores(im: ImovelResumo): void {
    this.selecionado.set(im);
    this.indicadoresAbertos.set(true);
  }
}
