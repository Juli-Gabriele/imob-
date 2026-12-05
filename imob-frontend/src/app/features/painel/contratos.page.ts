import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  Check,
  CircleDashed,
  FileSignature,
  LucideAngularModule,
  PenLine,
  X,
} from 'lucide-angular';
import { Observable, of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { ContratoService, NegociacaoService } from '../../core/services/negocio.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  AnaliseDocumento,
  Assinatura,
  Dossie,
  ParteContrato,
  StatusAnalise,
  StatusNegociacao,
} from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { rotuloStatus } from '../../shared/models/status-labels';
import { StatusLabelPipe } from '../../shared/pipes/status-label.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';

const ROTULO_ANALISE: Record<StatusAnalise, string> = {
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
};

@Component({
  selector: 'app-contratos-page',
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
        [titulo]="equipe() ? 'Contratos e assinaturas' : 'Meus contratos'"
        [subtitulo]="subtitulo()"
      />

      <div class="abas" role="group" aria-label="Filtrar">
        @for (f of filtros; track f.label) {
          <button
            type="button"
            [attr.aria-pressed]="status() === f.valor"
            (click)="status.set(f.valor)"
          >
            {{ f.label }}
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
          @for (d of lista.valor()?.content; track d.negociacao.id) {
            <article class="card item">
              <div class="item__topo">
                <div>
                  <a class="link titulo" [routerLink]="['/imoveis', d.negociacao.imovelId]">{{
                    d.negociacao.imovelTitulo
                  }}</a>
                  <p class="muted">
                    {{ d.negociacao.tipo === 'COMPRA' ? 'Venda' : 'Locação' }} · cliente
                    {{ d.negociacao.clienteNome }} · proprietário
                    {{ d.negociacao.proprietarioNome }}
                  </p>
                </div>
                @if (d.contrato && d.contrato.status !== 'CANCELADO') {
                  <app-status-badge [status]="d.contrato.status" />
                } @else {
                  <app-status-badge [status]="d.negociacao.status" />
                }
              </div>
              <div class="progresso">
                <div class="etapa" [class.ok]="d.analisesAprovadas === d.analises.length">
                  <span class="rotulo">Documentos</span>
                  <span class="barra"
                    ><span [style.width.%]="(d.analisesAprovadas / d.analises.length) * 100"></span
                  ></span>
                  <strong>{{ d.analisesAprovadas }}/{{ d.analises.length }}</strong>
                </div>
                <div class="etapa" [class.ok]="assinaturasFeitas(d) === 3">
                  <span class="rotulo">Assinaturas</span>
                  <span class="barra"
                    ><span [style.width.%]="(assinaturasFeitas(d) / 3) * 100"></span
                  ></span>
                  <strong>{{ assinaturasFeitas(d) }}/3</strong>
                </div>
              </div>
              <footer class="item__rodape">
                <span class="muted">{{ proximoPasso(d) }}</span>
                <button appButton type="button" tamanho="sm" (click)="abrir(d.negociacao.id)">
                  {{ precisaDeMim(d) ? 'Assinar contrato' : 'Abrir' }}
                </button>
              </footer>
            </article>
          } @empty {
            <app-empty-state
              titulo="Nenhum contrato por aqui"
              [mensagem]="
                equipe()
                  ? 'Quando uma proposta for aceita, a negociação aparece aqui para análise de documentos e contrato.'
                  : 'Quando seu negócio chegar à fase de contrato, ele aparece aqui.'
              "
            />
          }
        </div>
      }
    </div>

    <app-modal
      [titulo]="dossie.valor()?.negociacao?.imovelTitulo ?? 'Contrato'"
      tamanho="lg"
      [(aberto)]="aberto"
      (fechado)="fechar()"
    >
      @if (dossie.carregando() && !dossie.valor()) {
        <app-skeleton variante="texto" [linhas]="8" />
      } @else if (dossie.valor(); as d) {
        <div class="stack">
          <dl class="dl-grid">
            <div>
              <dt>Negócio</dt>
              <dd>{{ d.negociacao.tipo === 'COMPRA' ? 'Venda' : 'Locação' }}</dd>
            </div>
            <div>
              <dt>Cliente</dt>
              <dd>{{ d.negociacao.clienteNome }}</dd>
            </div>
            <div>
              <dt>Proprietário</dt>
              <dd>{{ d.negociacao.proprietarioNome }}</dd>
            </div>
            <div>
              <dt>Corretor</dt>
              <dd>{{ d.negociacao.corretorNome ?? '—' }}</dd>
            </div>
            <div>
              <dt>Etapa</dt>
              <dd>{{ d.negociacao.etapa | statusLabel }}</dd>
            </div>
            <div>
              <dt>Proposta aceita</dt>
              <dd>
                {{
                  d.negociacao.valorProposta ? (d.negociacao.valorProposta | moedaBrl) : 'Ainda não'
                }}
              </dd>
            </div>
          </dl>

          <section class="stack">
            <h3 class="secao-titulo">1. Análise de documentos</h3>
            <ul class="analises">
              @for (a of d.analises; track a.tipo) {
                <li [class]="'analise ' + a.status.toLowerCase()">
                  <span class="icone" aria-hidden="true">
                    <lucide-icon
                      [img]="
                        a.status === 'APROVADO'
                          ? i.Check
                          : a.status === 'REPROVADO'
                            ? i.X
                            : i.CircleDashed
                      "
                      [size]="16"
                    />
                  </span>
                  <div class="analise__texto">
                    <strong>{{ a.descricao }}</strong>
                    <span class="muted">
                      {{ rotuloAnalise(a.status)
                      }}{{ a.analisadoEm ? ' em ' + (a.analisadoEm | dataHora: 'data') : ''
                      }}{{ a.observacao ? ' — ' + a.observacao : '' }}
                    </span>
                  </div>
                  @if (podeConduzir(d) && !contratoVigente(d)) {
                    <div class="acoes-linha">
                      @if (a.status !== 'APROVADO') {
                        <button
                          appButton
                          type="button"
                          tamanho="sm"
                          variante="secundario"
                          (click)="analisar(d, a, 'APROVADO')"
                        >
                          Aprovar
                        </button>
                      }
                      @if (a.status !== 'REPROVADO') {
                        <button
                          appButton
                          type="button"
                          tamanho="sm"
                          variante="fantasma"
                          (click)="analisar(d, a, 'REPROVADO')"
                        >
                          Reprovar
                        </button>
                      }
                      @if (a.status !== 'PENDENTE') {
                        <button
                          appButton
                          type="button"
                          tamanho="sm"
                          variante="fantasma"
                          (click)="analisar(d, a, 'PENDENTE')"
                        >
                          Desfazer
                        </button>
                      }
                    </div>
                  }
                </li>
              }
            </ul>
          </section>

          <section class="stack">
            <h3 class="secao-titulo">2. Contrato</h3>
            @if (contratoVigente(d); as c) {
              <div class="contrato">
                <div class="contrato__topo">
                  <lucide-icon [img]="i.FileSignature" [size]="22" aria-hidden="true" />
                  <div>
                    <strong
                      >Contrato de
                      {{ d.negociacao.tipo === 'COMPRA' ? 'compra e venda' : 'locação' }} —
                      {{ c.valor | moedaBrl
                      }}{{ d.negociacao.tipo === 'ALUGUEL' ? '/mês' : '' }}</strong
                    >
                    <span class="muted">
                      Emitido em {{ c.emitidoEm | dataHora: 'data' }}
                      @if (c.dataInicio) {
                        · início {{ dataLocal(c.dataInicio) }}
                      }
                      @if (c.prazoMeses) {
                        · {{ c.prazoMeses }} meses
                      }
                    </span>
                  </div>
                  <app-status-badge [status]="c.status" />
                </div>
                @if (c.clausulas) {
                  <p class="clausulas">{{ c.clausulas }}</p>
                }
                <h4 class="assinaturas-titulo">Assinaturas</h4>
                <ul class="assinaturas">
                  @for (s of c.assinaturas; track s.parte) {
                    <li [class.feita]="!!s.assinadoEm">
                      <span class="icone" aria-hidden="true"
                        ><lucide-icon [img]="s.assinadoEm ? i.Check : i.PenLine" [size]="16"
                      /></span>
                      <div class="analise__texto">
                        <strong>{{ s.parte | statusLabel }}: {{ s.nome }}</strong>
                        <span class="muted">{{
                          s.assinadoEm
                            ? 'Assinou em ' + (s.assinadoEm | dataHora: 'dataHora')
                            : 'Aguardando assinatura'
                        }}</span>
                      </div>
                      @if (!s.assinadoEm && c.status === 'AGUARDANDO_ASSINATURAS') {
                        @if (eMinhaParte(d, s)) {
                          <button
                            appButton
                            type="button"
                            tamanho="sm"
                            (click)="assinar(d, s.parte, true)"
                          >
                            Assinar
                          </button>
                        } @else if (podeConduzir(d) && s.parte !== 'CORRETOR') {
                          <button
                            appButton
                            type="button"
                            tamanho="sm"
                            variante="contorno"
                            (click)="assinar(d, s.parte, false)"
                          >
                            Registrar assinatura
                          </button>
                        }
                      }
                    </li>
                  }
                </ul>
                @if (podeConduzir(d)) {
                  <div class="row fim">
                    <button
                      appButton
                      type="button"
                      variante="fantasma"
                      (click)="cancelarContrato(d)"
                    >
                      Cancelar contrato
                    </button>
                    @if (c.status === 'ASSINADO') {
                      <button
                        appButton
                        type="button"
                        [carregando]="salvando()"
                        (click)="concluir(d, c.valor)"
                      >
                        Concluir negociação e marcar como
                        {{ d.negociacao.tipo === 'COMPRA' ? 'vendido' : 'alugado' }}
                      </button>
                    }
                  </div>
                }
              </div>
            } @else if (d.negociacao.status === 'CONCLUIDA') {
              <p class="alerta-info">Negociação concluída.</p>
            } @else if (podeConduzir(d)) {
              @if (d.contrato?.status === 'CANCELADO') {
                <p class="alerta-erro">
                  Contrato anterior cancelado: {{ d.contrato?.motivoCancelamento }}
                </p>
              }
              @if (!d.negociacao.valorProposta) {
                <p class="alerta-info">O contrato é emitido depois que uma proposta for aceita.</p>
              } @else if (!d.podeEmitir) {
                <p class="alerta-info">Aprove todos os documentos para emitir o contrato.</p>
              } @else {
                <form class="stack" [formGroup]="form" (ngSubmit)="emitir(d)">
                  <div class="grid grid--3">
                    <app-form-field
                      [label]="
                        d.negociacao.tipo === 'COMPRA'
                          ? 'Valor da venda (R$)'
                          : 'Aluguel mensal (R$)'
                      "
                      fieldId="ct-valor"
                      [control]="form.controls.valor"
                      [obrigatorio]="true"
                    >
                      <input
                        id="ct-valor"
                        class="input"
                        type="number"
                        min="1"
                        step="100"
                        formControlName="valor"
                      />
                    </app-form-field>
                    @if (d.negociacao.tipo === 'ALUGUEL') {
                      <app-form-field
                        label="Início da locação"
                        fieldId="ct-inicio"
                        [obrigatorio]="true"
                      >
                        <input
                          id="ct-inicio"
                          class="input"
                          type="date"
                          formControlName="dataInicio"
                        />
                      </app-form-field>
                      <app-form-field label="Prazo (meses)" fieldId="ct-prazo" [obrigatorio]="true">
                        <input
                          id="ct-prazo"
                          class="input"
                          type="number"
                          min="1"
                          max="360"
                          formControlName="prazoMeses"
                        />
                      </app-form-field>
                    }
                  </div>
                  <app-form-field
                    label="Cláusulas e condições"
                    fieldId="ct-clausulas"
                    hint="Forma de pagamento, reajuste, multa, entrega das chaves etc."
                  >
                    <textarea
                      id="ct-clausulas"
                      class="textarea"
                      rows="4"
                      formControlName="clausulas"
                      maxlength="4000"
                    ></textarea>
                  </app-form-field>
                  <div>
                    <button appButton type="submit" [carregando]="salvando()">
                      Emitir contrato para assinatura
                    </button>
                  </div>
                </form>
              }
            } @else {
              <p class="alerta-info">
                O corretor está analisando os documentos. Você será avisado quando o contrato
                estiver pronto para assinar.
              </p>
            }
          </section>
        </div>
      }
    </app-modal>
  `,
  styles: `
    .lista {
      display: grid;
      gap: var(--space-4);
    }
    .item {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .item__topo {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      align-items: flex-start;
    }
    .item__topo p {
      margin: 2px 0 0;
      font-size: var(--font-size-sm);
    }
    .titulo {
      font-size: var(--font-size-lg);
    }
    .progresso {
      display: grid;
      gap: var(--space-2);
    }
    @media (min-width: 768px) {
      .progresso {
        grid-template-columns: 1fr 1fr;
        gap: var(--space-5);
      }
    }
    .etapa {
      display: grid;
      grid-template-columns: 100px 1fr auto;
      gap: var(--space-2);
      align-items: center;
      font-size: var(--font-size-sm);
    }
    .etapa .rotulo {
      color: var(--color-muted);
    }
    .barra {
      height: 8px;
      border-radius: var(--radius-pill);
      background: var(--color-light);
      overflow: hidden;
    }
    .barra span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--color-primary);
    }
    .etapa.ok .barra span {
      background: var(--color-success);
    }
    .item__rodape {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      align-items: center;
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border);
      font-size: var(--font-size-sm);
    }
    .analises,
    .assinaturas {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .analises li,
    .assinaturas li {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-3);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-field);
    }
    .icone {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-surface);
      color: var(--color-muted);
    }
    .aprovado .icone,
    .feita .icone {
      background: var(--color-success-soft);
      color: var(--color-success);
    }
    .reprovado .icone {
      background: var(--color-danger-soft);
      color: var(--color-danger);
    }
    .analises li.reprovado {
      border-color: var(--color-danger-soft);
    }
    .analise__texto {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .analise__texto .muted {
      font-size: var(--font-size-xs);
    }
    .contrato {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding: var(--space-4);
      border-radius: var(--radius-card);
      background: var(--color-surface);
    }
    .contrato__topo {
      display: flex;
      gap: var(--space-3);
      align-items: center;
    }
    .contrato__topo > lucide-icon {
      color: var(--color-primary);
    }
    .contrato__topo div {
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .contrato__topo .muted {
      font-size: var(--font-size-sm);
    }
    .clausulas {
      margin: 0;
      white-space: pre-line;
      font-size: var(--font-size-sm);
    }
    .assinaturas-titulo {
      margin: 0;
      font-size: var(--font-size-sm);
    }
    .fim {
      justify-content: flex-end;
    }
  `,
})
export class ContratosPage {
  /** `?negociacao=` abre o contrato direto. */
  readonly negociacao = input<string>();

  private readonly auth = inject(AuthService);
  private readonly contratos = inject(ContratoService);
  private readonly negociacoes = inject(NegociacaoService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly i = { Check, CircleDashed, FileSignature, PenLine, X };
  protected readonly equipe = computed(() => this.auth.tem('CORRETOR') || this.auth.tem('ADMIN'));
  private readonly meuId = computed(() => this.auth.usuario()?.id);
  protected readonly subtitulo = computed(() =>
    this.equipe()
      ? 'Analise os documentos, emita o contrato, colha as assinaturas e conclua o negócio.'
      : 'Acompanhe a análise dos documentos e assine o contrato do seu negócio.',
  );

  protected readonly filtros: { valor: StatusNegociacao | null; label: string }[] = [
    { valor: 'EM_ANDAMENTO', label: 'Em andamento' },
    { valor: 'CONCLUIDA', label: 'Concluídos' },
    { valor: null, label: 'Todos' },
  ];
  protected readonly status = signal<StatusNegociacao | null>('EM_ANDAMENTO');
  protected readonly lista = carga(
    (s: StatusNegociacao | null) => this.contratos.listar({ status: s ?? undefined }),
    () => this.status(),
  );

  protected readonly aberto = signal(false);
  private readonly selecionada = signal<number | null>(null);
  protected readonly dossie = carga<Dossie | undefined, number | null>(
    (id) => (id ? this.contratos.dossie(id) : of(undefined)),
    () => this.selecionada(),
  );
  protected readonly salvando = signal(false);
  protected readonly form = this.fb.group({
    valor: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    dataInicio: [''],
    prazoMeses: this.fb.control<number | null>(30),
    clausulas: [''],
  });

  constructor() {
    effect(() => {
      const id = Number(this.negociacao());
      if (id) {
        untracked(() => this.abrir(id));
      }
    });
    // Ao abrir outra negociação, o formulário recomeça com o valor da proposta aceita.
    // Atualizações do mesmo dossiê (análises, assinaturas) não apagam o que já foi digitado.
    let negociacaoDoForm: number | null = null;
    effect(() => {
      const d = this.dossie.valor();
      if (d && !d.contrato && d.negociacao.id !== negociacaoDoForm) {
        negociacaoDoForm = d.negociacao.id;
        untracked(() =>
          this.form.reset({
            valor: d.negociacao.valorProposta ?? null,
            dataInicio: '',
            prazoMeses: 30,
            clausulas: '',
          }),
        );
      }
    });
  }

  /** Data sem horário (yyyy-MM-dd) sem conversão de fuso. */
  protected dataLocal(iso: string): string {
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  }

  protected rotuloAnalise(s: StatusAnalise): string {
    return ROTULO_ANALISE[s];
  }

  protected contratoVigente(d: Dossie) {
    return d.contrato && d.contrato.status !== 'CANCELADO' ? d.contrato : null;
  }

  protected assinaturasFeitas(d: Dossie): number {
    return this.contratoVigente(d)?.assinaturas.filter((s) => !!s.assinadoEm).length ?? 0;
  }

  protected podeConduzir(d: Dossie): boolean {
    return (
      d.negociacao.status === 'EM_ANDAMENTO' &&
      (this.auth.tem('ADMIN') || d.negociacao.corretorId === this.meuId())
    );
  }

  protected eMinhaParte(d: Dossie, s: Assinatura): boolean {
    const id = this.meuId();
    return (
      (s.parte === 'CLIENTE' && d.negociacao.clienteId === id) ||
      (s.parte === 'PROPRIETARIO' && d.negociacao.proprietarioId === id) ||
      (s.parte === 'CORRETOR' &&
        (d.negociacao.corretorId ? d.negociacao.corretorId === id : this.auth.tem('ADMIN')))
    );
  }

  protected precisaDeMim(d: Dossie): boolean {
    const c = this.contratoVigente(d);
    return (
      !!c &&
      c.status === 'AGUARDANDO_ASSINATURAS' &&
      c.assinaturas.some((s) => !s.assinadoEm && this.eMinhaParte(d, s))
    );
  }

  protected proximoPasso(d: Dossie): string {
    const c = this.contratoVigente(d);
    if (d.negociacao.status === 'CONCLUIDA') {
      return 'Negócio concluído.';
    }
    if (d.negociacao.status === 'CANCELADA') {
      return 'Negociação cancelada.';
    }
    if (!d.negociacao.valorProposta) {
      return 'Aguardando proposta aceita.';
    }
    if (!c) {
      return d.analisesAprovadas < d.analises.length
        ? 'Próximo passo: analisar os documentos.'
        : 'Próximo passo: emitir o contrato.';
    }
    if (c.status === 'ASSINADO') {
      return this.equipe()
        ? 'Contrato assinado: conclua a negociação.'
        : 'Contrato assinado por todos.';
    }
    const faltam = c.assinaturas
      .filter((s) => !s.assinadoEm)
      .map((s) => rotuloStatus(s.parte).label.toLowerCase());
    return `Falta assinar: ${faltam.join(', ')}.`;
  }

  protected abrir(id: number): void {
    this.selecionada.set(id);
    this.dossie.recarregar();
    this.aberto.set(true);
  }

  protected fechar(): void {
    if (this.negociacao()) {
      void this.router.navigate([], { queryParams: {}, replaceUrl: true });
    }
    this.lista.recarregar();
  }

  private executar(acao: Observable<Dossie>, mensagem: string): void {
    executarAcao(acao, this.toast, mensagem, {
      salvando: this.salvando,
      aoConcluir: (d) => this.dossie.definir(d),
    });
  }

  protected async analisar(d: Dossie, a: AnaliseDocumento, status: StatusAnalise): Promise<void> {
    let observacao: string | undefined;
    if (status === 'REPROVADO') {
      const r = await this.confirmacao.abrir({
        titulo: 'Reprovar documento',
        mensagem: `"${a.descricao}" será marcado como reprovado. O cliente precisa reenviar ou corrigir.`,
        textoConfirmar: 'Reprovar',
        perigo: true,
        pedirJustificativa: true,
        rotuloJustificativa: 'Motivo da reprovação',
      });
      if (!r.confirmado) {
        return;
      }
      observacao = r.justificativa;
    }
    const msg =
      status === 'APROVADO'
        ? 'Documento aprovado.'
        : status === 'REPROVADO'
          ? 'Documento reprovado.'
          : 'Análise desfeita.';
    this.executar(this.contratos.analisar(d.negociacao.id, a.tipo, status, observacao), msg);
  }

  protected emitir(d: Dossie): void {
    const v = this.form.getRawValue();
    if (
      this.form.invalid ||
      (d.negociacao.tipo === 'ALUGUEL' && (!v.dataInicio || !v.prazoMeses))
    ) {
      this.form.markAllAsTouched();
      this.toast.alerta('Preencha o valor e, na locação, a data de início e o prazo.');
      return;
    }
    this.executar(
      this.contratos.emitir(d.negociacao.id, {
        valor: Number(v.valor),
        dataInicio: d.negociacao.tipo === 'ALUGUEL' ? v.dataInicio : undefined,
        prazoMeses: d.negociacao.tipo === 'ALUGUEL' ? Number(v.prazoMeses) : undefined,
        clausulas: v.clausulas || undefined,
      }),
      'Contrato emitido. Cliente e proprietário foram avisados para assinar.',
    );
  }

  protected async assinar(d: Dossie, parte: ParteContrato, propria: boolean): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: propria ? 'Assinar contrato' : 'Registrar assinatura',
      mensagem: propria
        ? 'Ao confirmar, você declara que leu e concorda com o contrato. A assinatura fica registrada com data e hora.'
        : `Confirme que o ${rotuloStatus(parte).label.toLowerCase()} assinou o contrato presencialmente.`,
      textoConfirmar: propria ? 'Assinar' : 'Registrar',
    });
    if (r.confirmado) {
      this.executar(
        this.contratos.assinar(d.negociacao.id, parte),
        propria ? 'Contrato assinado.' : 'Assinatura registrada.',
      );
    }
  }

  protected async cancelarContrato(d: Dossie): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Cancelar contrato',
      mensagem:
        'As assinaturas deste contrato perdem a validade. Você poderá refazer as análises e emitir um novo.',
      textoConfirmar: 'Cancelar contrato',
      textoCancelar: 'Voltar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Motivo',
    });
    if (r.confirmado) {
      this.executar(
        this.contratos.cancelar(d.negociacao.id, r.justificativa ?? ''),
        'Contrato cancelado.',
      );
    }
  }

  protected async concluir(d: Dossie, valor: number): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Concluir negociação',
      mensagem: `O imóvel será marcado como ${d.negociacao.tipo === 'COMPRA' ? 'vendido' : 'alugado'} e sai da busca. As outras propostas são encerradas.`,
      textoConfirmar: 'Concluir',
    });
    if (!r.confirmado) {
      return;
    }
    executarAcao(
      this.negociacoes.concluir(d.negociacao.id, valor),
      this.toast,
      'Negócio concluído!',
      {
        salvando: this.salvando,
        aoConcluir: () => {
          this.dossie.recarregar();
          this.lista.recarregar();
        },
      },
    );
  }
}
