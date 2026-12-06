import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { PropostaService } from '../../core/services/negocio.service';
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
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Proposta, PropostaDetalhe, StatusProposta } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { StatusLabelPipe } from '../../shared/pipes/status-label.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';

type Aba = 'andamento' | 'encerradas' | 'todas';
const EM_ANDAMENTO: StatusProposta[] = ['ENVIADA', 'EM_ANALISE', 'SUSPENSA', 'CONTRAPROPOSTA'];

@Component({
  selector: 'app-propostas-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    DataHoraPipe,
    MoedaBrlPipe,
    StatusLabelPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header [titulo]="titulo()" [subtitulo]="subtitulo()" />

      <div class="abas" role="group" aria-label="Filtrar propostas">
        <button
          type="button"
          [attr.aria-pressed]="aba() === 'andamento'"
          (click)="aba.set('andamento')"
        >
          Em andamento
        </button>
        <button
          type="button"
          [attr.aria-pressed]="aba() === 'encerradas'"
          (click)="aba.set('encerradas')"
        >
          Encerradas
        </button>
        <button type="button" [attr.aria-pressed]="aba() === 'todas'" (click)="aba.set('todas')">
          Todas
        </button>
      </div>

      <app-data-table
        [colunas]="colunas()"
        [linhas]="linhas()"
        legenda="Propostas"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhuma proposta aqui"
        [mensagemVazio]="
          papel() === 'CLIENTE'
            ? 'Abra um imóvel e clique em “Fazer proposta”.'
            : 'Quando houver propostas, elas aparecem aqui.'
        "
        [rastrear]="rastrear"
      >
        <ng-template appCelula="imovel" let-p>
          <a class="link" [routerLink]="['/imoveis', p.imovelId]">{{ p.imovelTitulo }}</a>
          <span class="sub"
            >{{ p.tipo | statusLabel }} ·
            {{ p.autor === 'CLIENTE' ? 'do cliente' : 'contraproposta do proprietário' }}</span
          >
        </ng-template>
        <ng-template appCelula="valor" let-p>
          <strong>{{ p.valor | moedaBrl }}</strong>
          <span class="sub">válida até {{ p.validade | dataHora: 'data' }}</span>
        </ng-template>
        <ng-template appCelula="status" let-p>
          <app-status-badge [status]="p.status" />
        </ng-template>
        <ng-template appCelula="acoes" let-p>
          <div class="acoes-linha">
            @if (podeEncaminhar(p)) {
              <button appButton type="button" tamanho="sm" (click)="encaminhar(p)">
                Encaminhar ao proprietário
              </button>
            }
            @if (podeDecidir(p)) {
              <button appButton type="button" tamanho="sm" (click)="aceitar(p)">Aceitar</button>
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="contorno"
                (click)="abrirContraproposta(p)"
              >
                Contrapropor
              </button>
              <button appButton type="button" tamanho="sm" variante="perigo" (click)="rejeitar(p)">
                Rejeitar
              </button>
            }
            @if (podeRetirar(p)) {
              <button appButton type="button" tamanho="sm" variante="fantasma" (click)="retirar(p)">
                Retirar
              </button>
            }
            <button
              appButton
              type="button"
              tamanho="sm"
              variante="fantasma"
              (click)="verDetalhe(p)"
            >
              Detalhes
            </button>
          </div>
        </ng-template>
      </app-data-table>
    </div>

    <app-modal titulo="Detalhes da proposta" tamanho="lg" [(aberto)]="detalheAberto">
      @if (detalhe.carregando()) {
        <app-skeleton variante="texto" [linhas]="6" />
      } @else if (detalhe.valor(); as d) {
        <div class="stack">
          <dl class="dl-grid">
            <div>
              <dt>Imóvel</dt>
              <dd>{{ d.proposta.imovelTitulo }}</dd>
            </div>
            <div>
              <dt>Cliente</dt>
              <dd>{{ d.proposta.clienteNome }}</dd>
            </div>
            <div>
              <dt>Tipo</dt>
              <dd>{{ d.proposta.tipo | statusLabel }}</dd>
            </div>
            <div>
              <dt>Valor</dt>
              <dd>{{ d.proposta.valor | moedaBrl }}</dd>
            </div>
            <div>
              <dt>Pagamento</dt>
              <dd>{{ d.proposta.formaPagamento || '—' }}</dd>
            </div>
            <div>
              <dt>Situação</dt>
              <dd><app-status-badge [status]="d.proposta.status" /></dd>
            </div>
            @if (d.proposta.clienteContato; as ct) {
              <div>
                <dt>Contato do cliente</dt>
                <dd>{{ ct.email }}{{ ct.telefone ? ' · ' + ct.telefone : '' }}</dd>
              </div>
            }
          </dl>
          @if (d.proposta.condicoes) {
            <p><strong>Condições:</strong> {{ d.proposta.condicoes }}</p>
          }
          @if (d.proposta.justificativa) {
            <p class="alerta-info">
              <strong>Justificativa:</strong> {{ d.proposta.justificativa }}
            </p>
          }
          @if (d.cadeia.length > 1) {
            <h3 class="secao-titulo">Rodadas de negociação</h3>
            <ol class="cadeia">
              @for (c of d.cadeia; track c.id) {
                <li [class.atual]="c.id === d.proposta.id">
                  <strong>{{ c.valor | moedaBrl }}</strong> ·
                  {{ c.autor === 'CLIENTE' ? 'Cliente' : 'Proprietário' }} ·
                  <app-status-badge [status]="c.status" />
                </li>
              }
            </ol>
          }
          <h3 class="secao-titulo">Histórico</h3>
          <ol class="historico">
            @for (h of d.historico; track $index) {
              <li>
                <span class="data">{{ h.data | dataHora: 'dataHora' }}</span>
                {{ h.de ? (h.de | statusLabel) + ' → ' : ''
                }}<strong>{{ h.para | statusLabel }}</strong>
                @if (h.justificativa) {
                  <span class="muted"> — {{ h.justificativa }}</span>
                }
              </li>
            }
          </ol>
        </div>
      }
    </app-modal>

    <app-modal titulo="Contraproposta" tamanho="sm" [(aberto)]="contraAberta">
      <form id="form-contra" class="stack" [formGroup]="formContra" (ngSubmit)="contrapropor()">
        <app-form-field
          label="Novo valor (R$)"
          fieldId="cp-valor"
          [control]="formContra.controls.valor"
          [obrigatorio]="true"
        >
          <input
            id="cp-valor"
            class="input"
            type="number"
            min="1"
            step="100"
            formControlName="valor"
          />
        </app-form-field>
        <app-form-field label="Condições (opcional)" fieldId="cp-cond">
          <textarea
            id="cp-cond"
            class="textarea"
            rows="3"
            formControlName="condicoes"
            maxlength="1000"
          ></textarea>
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="contraAberta.set(false)">
          Voltar
        </button>
        <button appButton type="submit" form="form-contra" [carregando]="salvando()">
          Enviar contraproposta
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .cadeia,
    .historico {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding-left: var(--space-5);
      font-size: var(--font-size-sm);
    }
    .cadeia .atual {
      font-weight: 700;
    }
    .data {
      margin-right: var(--space-2);
      color: var(--color-muted);
    }
    p {
      margin: 0;
    }
  `,
})
export class PropostasPage {
  private readonly auth = inject(AuthService);
  private readonly propostas = inject(PropostaService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);

  protected readonly papel = this.auth.papelPrincipal;
  private readonly meuId = computed(() => this.auth.usuario()?.id);
  protected readonly titulo = computed(() =>
    this.papel() === 'CLIENTE'
      ? 'Minhas propostas'
      : this.papel() === 'PROPRIETARIO'
        ? 'Propostas recebidas'
        : 'Propostas',
  );
  protected readonly subtitulo = computed(() => {
    switch (this.papel()) {
      case 'CLIENTE':
        return 'Acompanhe suas ofertas e responda às contrapropostas.';
      case 'PROPRIETARIO':
        return 'Aceite, rejeite ou faça uma contraproposta.';
      case 'CORRETOR':
        return 'Encaminhe as propostas recebidas ao proprietário.';
      default:
        return 'Todas as propostas da plataforma.';
    }
  });

  protected readonly aba = signal<Aba>('andamento');
  protected readonly lista = carga(() => this.propostas.listar({ size: 100 }));
  protected readonly linhas = computed(() => {
    const todas = this.lista.valor()?.content ?? [];
    const aba = this.aba();
    return aba === 'todas'
      ? todas
      : todas.filter((p) => EM_ANDAMENTO.includes(p.status) === (aba === 'andamento'));
  });
  protected readonly colunas = computed<ColunaTabela<Proposta>[]>(() => [
    { chave: 'imovel', titulo: 'Imóvel' },
    ...(this.papel() === 'CLIENTE'
      ? []
      : [{ chave: 'cliente', titulo: 'Cliente', valor: (p: Proposta) => p.clienteNome }]),
    { chave: 'valor', titulo: 'Valor' },
    {
      chave: 'criada',
      titulo: 'Enviada em',
      valor: (p: Proposta) => (p.criadaEm ? new Date(p.criadaEm).toLocaleDateString('pt-BR') : ''),
      ocultarNoCelular: true,
    },
    { chave: 'status', titulo: 'Situação' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ]);
  protected readonly rastrear = (p: Proposta) => p.id;

  protected readonly detalheAberto = signal(false);
  private readonly detalheId = signal<number | null>(null);
  protected readonly detalhe = carga<PropostaDetalhe | undefined, number | null>(
    (id) => (id ? this.propostas.detalhe(id) : of(undefined)),
    () => this.detalheId(),
  );

  protected readonly contraAberta = signal(false);
  protected readonly salvando = signal(false);
  private emEdicao: Proposta | null = null;
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly formContra = this.fb.group({
    valor: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    condicoes: [''],
  });

  // As permissões usam os ids gravados na proposta, não o papel principal: quem tem dois
  // papéis (ex.: cliente e proprietário) continua podendo agir como cada um deles.
  protected podeEncaminhar(p: Proposta): boolean {
    return p.status === 'ENVIADA' && (this.auth.tem('ADMIN') || p.corretorId === this.meuId());
  }

  /**
   * Decide quem recebeu a oferta: o proprietário decide a do cliente depois que o corretor
   * encaminha, e o cliente a contraproposta.
   */
  protected podeDecidir(p: Proposta): boolean {
    return (
      p.status === 'EM_ANALISE' &&
      (p.autor === 'CLIENTE' ? p.proprietarioId : p.clienteId) === this.meuId()
    );
  }

  protected podeRetirar(p: Proposta): boolean {
    return (
      p.autor === 'CLIENTE' &&
      p.clienteId === this.meuId() &&
      (p.status === 'ENVIADA' || p.status === 'EM_ANALISE')
    );
  }

  private executar(acao: Observable<unknown>, mensagem: string, aoConcluir?: () => void): void {
    executarAcao(acao, this.toast, mensagem, {
      salvando: this.salvando,
      aoConcluir: () => {
        aoConcluir?.();
        this.lista.recarregar();
      },
    });
  }

  protected verDetalhe(p: Proposta): void {
    this.detalheId.set(p.id);
    this.detalhe.recarregar();
    this.detalheAberto.set(true);
  }

  protected encaminhar(p: Proposta): void {
    this.executar(this.propostas.encaminhar(p.id), 'Proposta encaminhada ao proprietário.');
  }

  protected async aceitar(p: Proposta): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Aceitar proposta',
      mensagem: `Aceitar a proposta de ${p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} para "${p.imovelTitulo}"? Uma negociação será aberta e outras propostas do mesmo tipo ficam suspensas.`,
      textoConfirmar: 'Aceitar',
    });
    if (r.confirmado) {
      this.executar(this.propostas.aceitar(p.id), 'Proposta aceita! A negociação foi aberta.');
    }
  }

  protected async rejeitar(p: Proposta): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Rejeitar proposta',
      mensagem: `Rejeitar a proposta para "${p.imovelTitulo}"?`,
      textoConfirmar: 'Rejeitar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Justificativa (enviada à outra parte)',
    });
    if (r.confirmado) {
      this.executar(this.propostas.rejeitar(p.id, r.justificativa), 'Proposta rejeitada.');
    }
  }

  protected async retirar(p: Proposta): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Retirar proposta',
      mensagem: 'A proposta deixará de valer. Deseja continuar?',
      textoConfirmar: 'Retirar',
      perigo: true,
    });
    if (r.confirmado) {
      this.executar(this.propostas.retirar(p.id), 'Proposta retirada.');
    }
  }

  protected abrirContraproposta(p: Proposta): void {
    this.emEdicao = p;
    this.formContra.reset({ valor: p.valor, condicoes: '' });
    this.contraAberta.set(true);
  }

  protected contrapropor(): void {
    if (!this.emEdicao || this.formContra.invalid) {
      this.formContra.markAllAsTouched();
      return;
    }
    const v = this.formContra.getRawValue();
    this.executar(
      this.propostas.contrapropor(this.emEdicao.id, {
        valor: Number(v.valor),
        condicoes: v.condicoes || undefined,
      }),
      'Contraproposta enviada.',
      () => this.contraAberta.set(false),
    );
  }
}
