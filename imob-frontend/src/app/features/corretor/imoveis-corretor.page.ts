import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { ImovelService } from '../../core/services/imovel.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import {
  CelulaDirective,
  ColunaTabela,
  DataTableComponent,
} from '../../shared/components/data-table/data-table.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Finalidade, ImovelResumo, StatusDisponibilidade } from '../../shared/models';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

interface OpcaoSituacao {
  finalidade: Finalidade;
  destino: StatusDisponibilidade;
  rotulo: string;
  ajuda: string;
}

/** O corretor marca negociação, venda ou aluguel quando o negócio acontece fora da plataforma. */
@Component({
  selector: 'app-imoveis-corretor-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    MoedaBrlPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Imóveis sob sua responsabilidade"
        subtitulo="Aprove os anúncios novos e atualize a situação de cada imóvel."
      >
        <a appButton variante="contorno" routerLink="/imoveis">Ver vitrine pública</a>
      </app-page-header>
      <div class="abas" role="group" aria-label="Filtrar">
        <button
          type="button"
          [attr.aria-pressed]="filtro() === 'todos'"
          (click)="filtro.set('todos')"
        >
          Todos
        </button>
        <button
          type="button"
          [attr.aria-pressed]="filtro() === 'pendentes'"
          (click)="filtro.set('pendentes')"
        >
          Aguardando aprovação
          @if (pendentes()) {
            ({{ pendentes() }})
          }
        </button>
        <button
          type="button"
          [attr.aria-pressed]="filtro() === 'disponiveis'"
          (click)="filtro.set('disponiveis')"
        >
          Disponíveis
        </button>
        <button
          type="button"
          [attr.aria-pressed]="filtro() === 'negociando'"
          (click)="filtro.set('negociando')"
        >
          Em negociação
        </button>
        <button
          type="button"
          [attr.aria-pressed]="filtro() === 'fechados'"
          (click)="filtro.set('fechados')"
        >
          Vendidos e alugados
        </button>
      </div>

      <app-data-table
        [colunas]="colunas"
        [linhas]="filtrados()"
        legenda="Imóveis sob sua responsabilidade"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhum imóvel"
        mensagemVazio="O proprietário escolhe o corretor quando cadastra o imóvel."
        [rastrear]="rastrear"
      >
        <ng-template appCelula="imovel" let-im>
          <div class="imovel">
            <img [src]="im.capaUrl | foto | async" alt="" />
            <div>
              <a class="link" [routerLink]="['/imoveis', im.id]">{{ im.titulo }}</a>
              <span class="sub">{{ im.bairro }}, {{ im.cidade }} · {{ im.tipo }}</span>
            </div>
          </div>
        </ng-template>
        <ng-template appCelula="situacao" let-im>
          <div class="situacoes">
            @if (im.venda) {
              <span class="situacao"
                >Venda {{ im.precoVenda | moedaBrl: true }}
                <app-status-badge [status]="im.dispVenda ?? im.statusAprovacao"
              /></span>
            }
            @if (im.aluguel) {
              <span class="situacao"
                >Aluguel {{ im.valorAluguel | moedaBrl: true }}
                <app-status-badge [status]="im.dispAluguel ?? im.statusAprovacao"
              /></span>
            }
          </div>
        </ng-template>
        <ng-template appCelula="acoes" let-im>
          <div class="acoes-linha">
            @if (im.statusAprovacao === 'PENDENTE') {
              <a appButton tamanho="sm" variante="fantasma" [routerLink]="['/imoveis', im.id]"
                >Ver anúncio</a
              >
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="perigo"
                [disabled]="decidindo() === im.id"
                (click)="rejeitar(im)"
              >
                Rejeitar
              </button>
              <button
                appButton
                type="button"
                tamanho="sm"
                [carregando]="decidindo() === im.id"
                (click)="aprovar(im)"
              >
                Aprovar e publicar
              </button>
            } @else if (opcoes(im).length) {
              <button appButton type="button" tamanho="sm" (click)="abrir(im)">
                Alterar situação
              </button>
            } @else {
              <span class="muted sub">{{
                im.statusAprovacao === 'APROVADO' ? 'Negócio fechado' : 'Aguardando publicação'
              }}</span>
            }
          </div>
        </ng-template>
      </app-data-table>
    </div>

    <app-modal [titulo]="'Situação: ' + (selecionado()?.titulo ?? '')" [(aberto)]="aberto">
      @if (selecionado(); as im) {
        <form id="form-situacao" class="stack" [formGroup]="form" (ngSubmit)="salvar(im)">
          <fieldset class="opcoes">
            <legend>O que aconteceu?</legend>
            @for (o of opcoes(im); track $index) {
              <label class="opcao" [class.marcada]="escolhida() === $index">
                <input type="radio" formControlName="opcao" [value]="$index" />
                <span>
                  <strong>{{ o.rotulo }}</strong>
                  <span class="muted">{{ o.ajuda }}</span>
                </span>
              </label>
            }
          </fieldset>
          <app-form-field
            label="Motivo / observação"
            fieldId="sit-motivo"
            [control]="form.controls.motivo"
            [obrigatorio]="true"
            hint="Fica registrado na auditoria do imóvel."
          >
            <textarea
              id="sit-motivo"
              class="textarea"
              rows="3"
              formControlName="motivo"
              maxlength="300"
              placeholder="Ex.: vendido para cliente da imobiliária, contrato assinado no escritório"
            ></textarea>
          </app-form-field>
        </form>
      }
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="aberto.set(false)">
          Cancelar
        </button>
        <button appButton type="submit" form="form-situacao" [carregando]="salvando()">
          Salvar
        </button>
      </ng-container>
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
    .situacoes {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
    .situacao {
      display: inline-flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
      font-size: var(--font-size-sm);
    }
    .opcoes {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      border: none;
    }
    .opcao {
      display: flex;
      gap: var(--space-3);
      align-items: flex-start;
      padding: var(--space-3);
      border: 2px solid var(--color-border);
      border-radius: var(--radius-field);
      cursor: pointer;
    }
    .opcao.marcada {
      border-color: var(--color-primary);
      background: var(--color-light);
    }
    .opcao > span {
      display: flex;
      flex-direction: column;
    }
    .opcao .muted {
      font-size: var(--font-size-xs);
    }
  `,
})
export class ImoveisCorretorPage {
  private readonly imoveis = inject(ImovelService);
  private readonly toast = inject(NotificationToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  private readonly confirmacao = inject(ConfirmDialogService);

  protected readonly filtro = signal<
    'todos' | 'pendentes' | 'disponiveis' | 'negociando' | 'fechados'
  >('todos');
  protected readonly decidindo = signal<number | null>(null);
  protected readonly pendentes = computed(
    () =>
      (this.lista.valor()?.content ?? []).filter((i) => i.statusAprovacao === 'PENDENTE').length,
  );
  protected readonly lista = carga(() => this.imoveis.doCorretor({ size: 100 }));
  protected readonly filtrados = computed(() => {
    const f = this.filtro();
    const situacoes = (i: ImovelResumo) => [
      i.venda ? i.dispVenda : undefined,
      i.aluguel ? i.dispAluguel : undefined,
    ];
    return (this.lista.valor()?.content ?? []).filter((i) => {
      const s = situacoes(i);
      switch (f) {
        case 'pendentes':
          return i.statusAprovacao === 'PENDENTE';
        case 'disponiveis':
          return s.includes('DISPONIVEL');
        case 'negociando':
          return s.includes('EM_NEGOCIACAO');
        case 'fechados':
          return s.includes('VENDIDO') || s.includes('ALUGADO');
        default:
          return true;
      }
    });
  });
  protected readonly colunas: ColunaTabela<ImovelResumo>[] = [
    { chave: 'imovel', titulo: 'Imóvel' },
    { chave: 'situacao', titulo: 'Situação' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ];
  protected readonly rastrear = (i: ImovelResumo) => i.id;

  protected readonly aberto = signal(false);
  protected readonly salvando = signal(false);
  protected readonly selecionado = signal<ImovelResumo | null>(null);
  protected readonly form = this.fb.group({
    opcao: this.fb.control<number | null>(null, Validators.required),
    motivo: ['', [Validators.required, Validators.maxLength(300)]],
  });
  protected readonly escolhida = toSignal(this.form.controls.opcao.valueChanges, {
    initialValue: null,
  });

  protected opcoes(im: ImovelResumo): OpcaoSituacao[] {
    // Imóvel vendido não volta ao mercado por aqui.
    if (im.statusAprovacao !== 'APROVADO' || im.dispVenda === 'VENDIDO') {
      return [];
    }
    const lista: OpcaoSituacao[] = [];
    const montar = (f: Finalidade, atual: StatusDisponibilidade | undefined) => {
      const nome = f === 'VENDA' ? 'venda' : 'aluguel';
      const fechado: StatusDisponibilidade = f === 'VENDA' ? 'VENDIDO' : 'ALUGADO';
      const rotuloFechado = f === 'VENDA' ? 'Marcar como vendido' : 'Marcar como alugado';
      if (atual === 'DISPONIVEL' || atual === 'INDISPONIVEL') {
        lista.push({
          finalidade: f,
          destino: 'EM_NEGOCIACAO',
          rotulo: `Em negociação (${nome})`,
          ajuda: 'Negociação fora da plataforma: o imóvel sai da busca para esta finalidade.',
        });
        lista.push({
          finalidade: f,
          destino: fechado,
          rotulo: `${rotuloFechado}`,
          ajuda: 'Negócio fechado fora da plataforma. Propostas e visitas abertas são encerradas.',
        });
      }
      if (atual === 'DISPONIVEL') {
        lista.push({
          finalidade: f,
          destino: 'INDISPONIVEL',
          rotulo: `Pausar ${nome}`,
          ajuda: 'Tira o anúncio da busca temporariamente.',
        });
      }
      if (atual === 'INDISPONIVEL') {
        lista.push({
          finalidade: f,
          destino: 'DISPONIVEL',
          rotulo: `Reativar ${nome}`,
          ajuda: 'Volta a aparecer na busca.',
        });
      }
      if (atual === 'EM_NEGOCIACAO') {
        lista.push({
          finalidade: f,
          destino: fechado,
          rotulo: `${rotuloFechado}`,
          ajuda: 'A negociação fora da plataforma foi fechada.',
        });
        lista.push({
          finalidade: f,
          destino: 'DISPONIVEL',
          rotulo: `Negociação desfeita (${nome})`,
          ajuda: 'O imóvel volta a ficar disponível.',
        });
      }
      if (atual === 'ALUGADO') {
        lista.push({
          finalidade: f,
          destino: 'DISPONIVEL',
          rotulo: 'Fim da locação',
          ajuda: 'O imóvel volta a ficar disponível para aluguel.',
        });
      }
    };
    if (im.venda) {
      montar('VENDA', im.dispVenda);
    }
    if (im.aluguel) {
      montar('ALUGUEL', im.dispAluguel);
    }
    return lista;
  }

  protected aprovar(im: ImovelResumo): void {
    this.decidir(im, this.imoveis.aprovar(im.id), 'Anúncio aprovado e publicado.');
  }

  protected async rejeitar(im: ImovelResumo): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Rejeitar anúncio',
      mensagem: 'O proprietário recebe o motivo e pode corrigir e reenviar.',
      textoConfirmar: 'Rejeitar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Motivo da rejeição',
    });
    if (r.confirmado) {
      this.decidir(
        im,
        this.imoveis.rejeitar(im.id, r.justificativa ?? ''),
        'Anúncio rejeitado. O proprietário foi avisado.',
      );
    }
  }

  private decidir(im: ImovelResumo, acao: Observable<unknown>, mensagem: string): void {
    this.decidindo.set(im.id);
    acao.subscribe({
      next: () => {
        this.decidindo.set(null);
        this.toast.sucesso(mensagem);
        this.lista.recarregar();
      },
      error: (e: unknown) => {
        this.decidindo.set(null);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }

  protected abrir(im: ImovelResumo): void {
    this.selecionado.set(im);
    this.form.reset({ opcao: null, motivo: '' });
    this.aberto.set(true);
  }

  protected salvar(im: ImovelResumo): void {
    const v = this.form.getRawValue();
    const o = v.opcao === null ? undefined : this.opcoes(im)[v.opcao];
    if (!o || this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.alerta('Escolha a nova situação e informe o motivo.');
      return;
    }
    executarAcao(
      this.imoveis.mudarDisponibilidade(im.id, {
        finalidade: o.finalidade,
        status: o.destino,
        motivo: v.motivo.trim(),
      }),
      this.toast,
      'Situação do imóvel atualizada.',
      {
        salvando: this.salvando,
        aoConcluir: () => {
          this.aberto.set(false);
          this.lista.recarregar();
        },
      },
    );
  }
}
