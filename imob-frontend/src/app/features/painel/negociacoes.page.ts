import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MessageCircle } from 'lucide-angular';
import { Observable, of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { NegociacaoService } from '../../core/services/negocio.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  ETAPAS_NEGOCIACAO,
  EtapaNegociacao,
  Negociacao,
  NegociacaoDetalhe,
  Papel,
  StatusNegociacao,
} from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { StatusLabelPipe } from '../../shared/pipes/status-label.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';

@Component({
  selector: 'app-negociacoes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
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
      <app-page-header
        titulo="Negociações"
        [subtitulo]="
          conduz()
            ? 'Avance as etapas até a assinatura e registre o andamento.'
            : 'Acompanhe cada etapa até a conclusão.'
        "
      />

      <div class="abas" role="group" aria-label="Filtrar negociações">
        @for (s of filtros; track s.label) {
          <button
            type="button"
            [attr.aria-pressed]="status() === s.valor"
            (click)="status.set(s.valor)"
          >
            {{ s.label }}
          </button>
        }
      </div>

      @if (lista.carregando()) {
        <app-skeleton variante="card" />
      } @else if (lista.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="lista.erro()">
          <button appButton type="button" variante="contorno" (click)="lista.recarregar()">
            Tentar novamente
          </button>
        </app-empty-state>
      } @else {
        <div class="lista">
          @for (n of lista.valor()?.content; track n.id) {
            <article class="card negociacao">
              <header class="topo">
                <div>
                  <a class="link titulo" [routerLink]="['/imoveis', n.imovelId]">{{
                    n.imovelTitulo
                  }}</a>
                  <p class="muted">
                    {{ n.tipo | statusLabel }} · cliente {{ n.clienteNome }} · proprietário
                    {{ n.proprietarioNome
                    }}{{ n.corretorNome ? ' · corretor ' + n.corretorNome : '' }}
                  </p>
                </div>
                <app-status-badge [status]="n.status" />
              </header>
              <ol class="etapas" aria-label="Etapas">
                @for (e of etapas; track e; let idx = $index) {
                  <li
                    [class.feita]="idx < indice(n.etapa) || n.status === 'CONCLUIDA'"
                    [class.atual]="e === n.etapa && n.status === 'EM_ANDAMENTO'"
                    [attr.aria-current]="e === n.etapa ? 'step' : null"
                  >
                    <span class="bolinha">{{ idx + 1 }}</span>
                    <span class="rotulo">{{ e | statusLabel }}</span>
                  </li>
                }
              </ol>
              <footer class="rodape">
                <span class="muted"
                  >Início {{ n.inicio | dataHora: 'data' }}{{ n.valorFinal ? ' · valor final ' : ''
                  }}{{ n.valorFinal ? (n.valorFinal | moedaBrl) : '' }}</span
                >
                <div class="acoes-linha">
                  @for (p of destinatarios(n); track p) {
                    <button
                      appButton
                      type="button"
                      tamanho="sm"
                      variante="secundario"
                      [carregando]="contatando() === n.id + p"
                      [attr.aria-label]="rotuloWhatsapp(p) + ' pelo WhatsApp'"
                      (click)="conversar(n, p)"
                    >
                      <lucide-icon [img]="iconeWhatsapp" [size]="16" aria-hidden="true" />
                      {{ rotuloWhatsapp(p) }}
                    </button>
                  }
                  @if (podeConduzir(n)) {
                    @if (n.etapa === 'DOCUMENTACAO') {
                      <button appButton type="button" tamanho="sm" (click)="abrirConclusao(n)">
                        Concluir negociação
                      </button>
                    }
                    <button
                      appButton
                      type="button"
                      tamanho="sm"
                      [variante]="n.etapa === 'DOCUMENTACAO' ? 'secundario' : 'primario'"
                      (click)="abrirEtapa(n)"
                    >
                      Mudar etapa
                    </button>
                    <button
                      appButton
                      type="button"
                      tamanho="sm"
                      variante="fantasma"
                      (click)="cancelar(n)"
                    >
                      Cancelar
                    </button>
                  }
                  <button
                    appButton
                    type="button"
                    tamanho="sm"
                    variante="contorno"
                    (click)="verHistorico(n)"
                  >
                    Histórico
                  </button>
                </div>
              </footer>
            </article>
          } @empty {
            <app-empty-state
              titulo="Nenhuma negociação"
              mensagem="Quando uma proposta é aceita, a negociação começa aqui."
            />
          }
        </div>
      }
    </div>

    <app-modal titulo="Histórico da negociação" tamanho="lg" [(aberto)]="historicoAberto">
      @if (detalhe.carregando()) {
        <app-skeleton variante="texto" [linhas]="5" />
      } @else if (detalhe.valor(); as d) {
        <ol class="timeline">
          @for (h of d.historico; track $index) {
            <li [class.interna]="h.interna">
              <span class="data">{{ h.data | dataHora: 'dataHora' }}</span>
              @if (h.etapaDe && h.etapaPara && h.etapaDe !== h.etapaPara) {
                <strong>{{ h.etapaDe | statusLabel }} → {{ h.etapaPara | statusLabel }}</strong>
              }
              <p>{{ h.observacao }}{{ h.interna ? ' (nota interna)' : '' }}</p>
            </li>
          } @empty {
            <li class="muted">Sem registros.</li>
          }
        </ol>
        @if (podeConduzir(d.negociacao)) {
          <form class="nota" [formGroup]="formNota" (ngSubmit)="anotar(d.negociacao)">
            <label class="sr-only" for="neg-nota">Nota interna</label>
            <input
              id="neg-nota"
              class="input"
              formControlName="observacao"
              placeholder="Adicionar nota interna (só equipe vê)"
            />
            <button appButton type="submit" tamanho="sm" [carregando]="salvando()">Anotar</button>
          </form>
        }
      }
    </app-modal>

    <app-modal titulo="Mudar etapa" tamanho="sm" [(aberto)]="etapaAberta">
      <form id="form-etapa" class="stack" [formGroup]="formEtapa" (ngSubmit)="mudarEtapa()">
        <app-form-field
          label="Nova etapa"
          fieldId="neg-etapa"
          hint="Avance uma ou mais etapas, ou volte uma."
        >
          <select id="neg-etapa" class="native-select" formControlName="etapa">
            @for (e of etapas; track e) {
              <option [value]="e">{{ e | statusLabel }}</option>
            }
          </select>
        </app-form-field>
        <app-form-field
          label="Observação"
          fieldId="neg-obs"
          [control]="formEtapa.controls.observacao"
          [obrigatorio]="true"
        >
          <textarea id="neg-obs" class="textarea" rows="3" formControlName="observacao"></textarea>
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="etapaAberta.set(false)">
          Voltar
        </button>
        <button appButton type="submit" form="form-etapa" [carregando]="salvando()">Salvar</button>
      </ng-container>
    </app-modal>

    <app-modal titulo="Concluir negociação" tamanho="sm" [(aberto)]="conclusaoAberta">
      <form id="form-conclusao" class="stack" [formGroup]="formConclusao" (ngSubmit)="concluir()">
        <p class="muted">
          O imóvel passa a constar como {{ emEdicao()?.tipo === 'COMPRA' ? 'vendido' : 'alugado' }}
          e sai da busca. Cliente e proprietário são avisados.
        </p>
        <app-form-field
          label="Valor final (R$)"
          fieldId="neg-valor"
          [control]="formConclusao.controls.valorFinal"
          [obrigatorio]="true"
        >
          <input
            id="neg-valor"
            class="input"
            type="number"
            min="1"
            step="0.01"
            inputmode="decimal"
            formControlName="valorFinal"
          />
        </app-form-field>
        <app-form-field label="Observação" fieldId="neg-conc-obs">
          <textarea
            id="neg-conc-obs"
            class="textarea"
            rows="3"
            formControlName="observacao"
          ></textarea>
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="conclusaoAberta.set(false)">
          Voltar
        </button>
        <button appButton type="submit" form="form-conclusao" [carregando]="salvando()">
          Concluir
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .lista {
      display: grid;
      gap: var(--space-4);
    }
    .negociacao {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    .topo {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      align-items: flex-start;
    }
    .titulo {
      font-size: var(--font-size-lg);
    }
    .topo p {
      margin: 2px 0 0;
      font-size: var(--font-size-sm);
    }
    .etapas {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .etapas li {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      text-align: center;
    }
    .etapas li:not(:last-child)::after {
      content: '';
      position: absolute;
      top: 15px;
      left: calc(50% + 18px);
      right: calc(-50% + 18px);
      height: 2px;
      background: var(--color-border);
    }
    .etapas li.feita:not(:last-child)::after {
      background: var(--color-success);
    }
    .bolinha {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--color-surface);
      border: 2px solid var(--color-border);
      font-size: var(--font-size-sm);
      font-weight: 700;
      color: var(--color-muted);
    }
    .feita .bolinha {
      background: var(--color-success);
      border-color: var(--color-success);
      color: var(--color-on-dark);
    }
    .atual .bolinha {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-on-dark);
      box-shadow: var(--focus-ring);
    }
    .rotulo {
      font-size: var(--font-size-xs);
      color: var(--color-muted);
    }
    .atual .rotulo {
      color: var(--color-primary);
      font-weight: 700;
    }
    @media (max-width: 575px) {
      .rotulo {
        display: none;
      }
    }
    .rodape {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      justify-content: space-between;
      align-items: center;
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border);
      font-size: var(--font-size-sm);
    }
    .timeline {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0 0 0 var(--space-4);
      border-left: 2px solid var(--color-primary-soft);
      list-style: none;
    }
    .timeline li {
      position: relative;
    }
    .timeline li::before {
      content: '';
      position: absolute;
      left: calc(-1 * var(--space-4) - 6px);
      top: 6px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--color-primary);
    }
    .timeline li.interna::before {
      background: var(--color-warning);
    }
    .timeline p {
      margin: 2px 0 0;
    }
    .data {
      display: block;
      font-size: var(--font-size-xs);
      color: var(--color-muted);
    }
    .nota {
      display: flex;
      gap: var(--space-2);
      margin-top: var(--space-4);
    }
  `,
})
export class NegociacoesPage {
  private readonly auth = inject(AuthService);
  private readonly negociacoes = inject(NegociacaoService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly whatsapp = inject(WhatsappService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly etapas = ETAPAS_NEGOCIACAO;
  protected readonly conduz = computed(() => this.auth.tem('CORRETOR') || this.auth.tem('ADMIN'));
  /** Só o corretor tem a tela de documentos e contrato. */
  protected readonly filtros: { valor: StatusNegociacao | null; label: string }[] = [
    { valor: 'EM_ANDAMENTO', label: 'Em andamento' },
    { valor: 'CONCLUIDA', label: 'Concluídas' },
    { valor: 'CANCELADA', label: 'Canceladas' },
    { valor: null, label: 'Todas' },
  ];
  protected readonly status = signal<StatusNegociacao | null>('EM_ANDAMENTO');
  protected readonly lista = carga(
    (s: StatusNegociacao | null) => this.negociacoes.listar({ status: s ?? undefined, size: 50 }),
    () => this.status(),
  );

  protected readonly historicoAberto = signal(false);
  private readonly detalheId = signal<number | null>(null);
  protected readonly detalhe = carga<NegociacaoDetalhe | undefined, number | null>(
    (id) => (id ? this.negociacoes.detalhe(id) : of(undefined)),
    () => this.detalheId(),
  );

  protected readonly salvando = signal(false);
  protected readonly iconeWhatsapp = MessageCircle;
  protected readonly contatando = signal<string | null>(null);
  protected readonly etapaAberta = signal(false);
  protected readonly emEdicao = signal<Negociacao | null>(null);
  protected readonly formEtapa = this.fb.group({
    etapa: this.fb.control<EtapaNegociacao>('VISITA'),
    observacao: ['', Validators.required],
  });
  protected readonly formNota = this.fb.group({ observacao: ['', Validators.required] });
  protected readonly conclusaoAberta = signal(false);
  protected readonly formConclusao = this.fb.group({
    valorFinal: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    observacao: [''],
  });

  protected indice(e: EtapaNegociacao): number {
    return ETAPAS_NEGOCIACAO.indexOf(e);
  }

  /** Com quem o usuário conversa: o corretor responsável fala com cliente e proprietário; as partes, com o corretor. */
  protected destinatarios(n: Negociacao): Papel[] {
    const eu = this.auth.usuario()?.id;
    if (eu === undefined) {
      return [];
    }
    if (n.corretorId === eu) {
      return ['CLIENTE', 'PROPRIETARIO'];
    }
    return n.clienteId === eu || n.proprietarioId === eu ? ['CORRETOR'] : [];
  }

  protected rotuloWhatsapp(p: Papel): string {
    return {
      CLIENTE: 'Conversar com cliente',
      PROPRIETARIO: 'Conversar com proprietário',
      CORRETOR: 'Conversar com corretor',
      ADMIN: '',
    }[p];
  }

  protected async conversar(n: Negociacao, p: Papel): Promise<void> {
    this.contatando.set(n.id + p);
    await this.whatsapp.conversar(this.negociacoes.contatos(n.id), p);
    this.contatando.set(null);
  }

  protected podeConduzir(n: Negociacao): boolean {
    return (
      n.status === 'EM_ANDAMENTO' &&
      (this.auth.tem('ADMIN') || n.corretorId === this.auth.usuario()?.id)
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

  protected verHistorico(n: Negociacao): void {
    this.detalheId.set(n.id);
    this.detalhe.recarregar();
    this.historicoAberto.set(true);
  }

  protected abrirEtapa(n: Negociacao): void {
    this.emEdicao.set(n);
    const proxima =
      ETAPAS_NEGOCIACAO[Math.min(this.indice(n.etapa) + 1, ETAPAS_NEGOCIACAO.length - 1)];
    this.formEtapa.reset({ etapa: proxima, observacao: '' });
    this.etapaAberta.set(true);
  }

  protected mudarEtapa(): void {
    const n = this.emEdicao();
    if (!n || this.formEtapa.invalid) {
      this.formEtapa.markAllAsTouched();
      return;
    }
    const v = this.formEtapa.getRawValue();
    this.executar(
      this.negociacoes.mudarEtapa(n.id, v.etapa, v.observacao),
      'Etapa atualizada. Cliente e proprietário foram avisados.',
      () => this.etapaAberta.set(false),
    );
  }

  protected abrirConclusao(n: Negociacao): void {
    this.emEdicao.set(n);
    this.formConclusao.reset({ valorFinal: null, observacao: '' });
    this.conclusaoAberta.set(true);
  }

  protected concluir(): void {
    const n = this.emEdicao();
    if (!n || this.formConclusao.invalid) {
      this.formConclusao.markAllAsTouched();
      return;
    }
    const v = this.formConclusao.getRawValue();
    this.executar(
      this.negociacoes.concluir(n.id, Number(v.valorFinal), v.observacao.trim() || undefined),
      'Negociação concluída. Cliente e proprietário foram avisados.',
      () => this.conclusaoAberta.set(false),
    );
  }

  protected async cancelar(n: Negociacao): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Cancelar negociação',
      mensagem: `Cancelar a negociação de "${n.imovelTitulo}"? O imóvel volta a ficar disponível.`,
      textoConfirmar: 'Cancelar negociação',
      textoCancelar: 'Voltar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Motivo',
    });
    if (r.confirmado) {
      this.executar(
        this.negociacoes.cancelar(n.id, r.justificativa ?? ''),
        'Negociação cancelada.',
      );
    }
  }

  protected anotar(n: Negociacao): void {
    if (this.formNota.invalid) {
      return;
    }
    this.salvando.set(true);
    this.negociacoes.observacao(n.id, this.formNota.getRawValue().observacao).subscribe({
      next: () => {
        this.salvando.set(false);
        this.formNota.reset();
        this.detalhe.recarregar();
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }
}
