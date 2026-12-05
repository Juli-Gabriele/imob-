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
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule, MessageSquare } from 'lucide-angular';
import { catchError, map, of } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { ClienteService } from '../../core/services/cliente.service';
import { MensagemService } from '../../core/services/comunicacao.service';
import { CorretorService } from '../../core/services/gestao.service';
import { PropostaService, VisitaService } from '../../core/services/negocio.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { StatusLabelPipe } from '../../shared/pipes/status-label.pipe';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-cliente-detalhe-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PropertyCardComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    DataHoraPipe,
    MoedaBrlPipe,
    StatusLabelPipe,
  ],
  template: `
    <div class="painel-pagina">
      @if (cliente.carregando()) {
        <app-skeleton variante="bloco" [altura]="200" />
      } @else if (cliente.erro()) {
        <app-empty-state tipo="erro" titulo="Cliente não encontrado" [mensagem]="cliente.erro()">
          <a appButton variante="contorno" routerLink="/corretor/clientes">Voltar</a>
        </app-empty-state>
      } @else if (cliente.valor(); as c) {
        <app-page-header
          [titulo]="c.nome"
          [subtitulo]="c.email"
          [migalhas]="[{ label: 'Clientes', link: '/corretor/clientes' }, { label: c.nome }]"
        >
          <button appButton type="button" [carregando]="abrindoConversa()" (click)="conversar()">
            <lucide-icon [img]="iconeMsg" [size]="18" aria-hidden="true" /> Enviar mensagem
          </button>
        </app-page-header>

        <div class="duas">
          <section class="card stack">
            <h2 class="secao-titulo">Contato</h2>
            <dl class="dl-grid">
              <div>
                <dt>E-mail</dt>
                <dd>{{ c.email }}</dd>
              </div>
              <div>
                <dt>Telefone</dt>
                <dd>{{ c.telefone ?? '—' }}</dd>
              </div>
              <div>
                <dt>CPF</dt>
                <dd>{{ c.cpf ? 'Cadastrado' : 'Não informado' }}</dd>
              </div>
              <div>
                <dt>Conta</dt>
                <dd>
                  <app-status-badge [status]="c.contaAtiva ? 'ATIVA' : 'PENDENTE_ATIVACAO'" />
                </dd>
              </div>
            </dl>
            @if (atendimento(); as a) {
              <label class="rotulo" for="cl-obs"
                >Anotações do atendimento ({{ a.origem | statusLabel }}, desde
                {{ a.inicio | dataHora: 'data' }})</label
              >
              <textarea
                id="cl-obs"
                class="textarea"
                rows="4"
                [formControl]="observacoes"
              ></textarea>
              <div class="row">
                <button
                  appButton
                  type="button"
                  tamanho="sm"
                  variante="secundario"
                  [carregando]="salvandoObs()"
                  (click)="salvarObservacoes(a.id)"
                >
                  Salvar anotações
                </button>
              </div>
            }
          </section>

          <section class="card stack">
            <h2 class="secao-titulo">Preferências</h2>
            @if (preferencias.carregando()) {
              <app-skeleton variante="texto" [linhas]="4" />
            } @else if (preferencias.valor(); as p) {
              <dl class="dl-grid">
                <div>
                  <dt>Busca</dt>
                  <dd>{{ p.finalidade | statusLabel }}</dd>
                </div>
                <div>
                  <dt>Cidades</dt>
                  <dd>{{ nomes(p.cidades) }}</dd>
                </div>
                <div>
                  <dt>Bairros</dt>
                  <dd>{{ nomes(p.bairros) }}</dd>
                </div>
                <div>
                  <dt>Tipos</dt>
                  <dd>{{ nomes(p.tipos) }}</dd>
                </div>
                @if (p.precoCompraMax) {
                  <div>
                    <dt>Compra até</dt>
                    <dd>{{ p.precoCompraMax | moedaBrl: true }}</dd>
                  </div>
                }
                @if (p.precoAluguelMax) {
                  <div>
                    <dt>Aluguel até</dt>
                    <dd>{{ p.precoAluguelMax | moedaBrl: true }}</dd>
                  </div>
                }
                <div>
                  <dt>Quartos</dt>
                  <dd>{{ p.quartosMin ?? 0 }}{{ p.quartosMax ? ' a ' + p.quartosMax : '+' }}</dd>
                </div>
              </dl>
            } @else {
              <p class="muted">O cliente ainda não cadastrou preferências.</p>
            }
          </section>
        </div>

        @if (recomendacoes.valor()?.length) {
          <section class="stack">
            <h2 class="secao-titulo">Imóveis para sugerir</h2>
            <div class="grid grid--3">
              @for (r of recomendacoes.valor(); track r.imovel.id) {
                <app-property-card
                  [imovel]="r.imovel"
                  [selo]="r.nota + '% compatível'"
                  [mostrarFavoritar]="false"
                />
              }
            </div>
          </section>
        }

        <div class="duas">
          <section class="card stack">
            <h2 class="secao-titulo">Visitas</h2>
            <ul class="lista">
              @for (v of visitasDoCliente(); track v.id) {
                <li>
                  <span
                    >{{ v.imovelTitulo }} ·
                    {{ v.inicioConfirmado ?? v.inicioSolicitado | dataHora: 'dataHora' }}</span
                  >
                  <app-status-badge [status]="v.status" />
                </li>
              } @empty {
                <li class="muted">Nenhuma visita.</li>
              }
            </ul>
          </section>
          <section class="card stack">
            <h2 class="secao-titulo">Propostas</h2>
            <ul class="lista">
              @for (p of propostasDoCliente(); track p.id) {
                <li>
                  <span>{{ p.imovelTitulo }} · {{ p.valor | moedaBrl }}</span>
                  <app-status-badge [status]="p.status" />
                </li>
              } @empty {
                <li class="muted">Nenhuma proposta.</li>
              }
            </ul>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .duas {
      display: grid;
      gap: var(--space-4);
    }
    @media (min-width: 1024px) {
      .duas {
        grid-template-columns: 1fr 1fr;
      }
    }
    .rotulo {
      font-size: var(--font-size-sm);
      font-weight: 600;
    }
    .lista {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista li {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--color-border);
      font-size: var(--font-size-sm);
    }
    .lista li:last-child {
      border-bottom: none;
    }
  `,
})
export class ClienteDetalhePage {
  readonly id = input.required<string>();

  private readonly corretor = inject(CorretorService);
  private readonly clienteService = inject(ClienteService);
  private readonly mensagens = inject(MensagemService);
  private readonly visitaService = inject(VisitaService);
  private readonly propostaService = inject(PropostaService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);

  protected readonly iconeMsg = MessageSquare;
  private readonly clienteId = computed(() => Number(this.id()));
  protected readonly cliente = carga(
    (id: number) => this.corretor.cliente(id),
    () => this.clienteId(),
  );
  protected readonly preferencias = carga(
    (id: number) => this.clienteService.preferenciasDoCliente(id).pipe(catchError(() => of(null))),
    () => this.clienteId(),
  );
  protected readonly recomendacoes = carga(
    (id: number) =>
      this.clienteService.recomendacoesDoCliente(id, { size: 6 }).pipe(
        map((p) => p.content),
        catchError(() => of([])),
      ),
    () => this.clienteId(),
  );
  private readonly atendimentos = carga(() => this.corretor.atendimentos({ size: 100 }));
  protected readonly atendimento = computed(() =>
    this.atendimentos
      .valor()
      ?.content.find((a) => a.clienteId === this.clienteId() && a.status === 'ATIVO'),
  );
  private readonly visitas = carga(() => this.visitaService.listar({ size: 100 }));
  private readonly propostas = carga(() => this.propostaService.listar({ size: 100 }));
  protected readonly visitasDoCliente = computed(() =>
    (this.visitas.valor()?.content ?? []).filter((v) => v.clienteId === this.clienteId()),
  );
  protected readonly propostasDoCliente = computed(() =>
    (this.propostas.valor()?.content ?? []).filter((p) => p.clienteId === this.clienteId()),
  );

  protected readonly observacoes = new FormControl('', { nonNullable: true });
  protected readonly salvandoObs = signal(false);
  protected readonly abrindoConversa = signal(false);

  constructor() {
    effect(() => {
      const a = this.atendimento();
      untracked(() => this.observacoes.setValue(a?.observacoes ?? ''));
    });
  }

  protected nomes(lista: { nome: string }[]): string {
    return lista.length ? lista.map((x) => x.nome).join(', ') : 'Qualquer';
  }

  protected salvarObservacoes(id: number): void {
    this.salvandoObs.set(true);
    this.corretor.atualizarAtendimento(id, { observacoes: this.observacoes.value }).subscribe({
      next: () => {
        this.salvandoObs.set(false);
        this.toast.sucesso('Anotações salvas.');
      },
      error: (e: unknown) => {
        this.salvandoObs.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }

  protected conversar(): void {
    this.abrindoConversa.set(true);
    this.mensagens.iniciar({ clientId: this.clienteId() }).subscribe({
      next: (c) => {
        this.abrindoConversa.set(false);
        void this.router.navigate(['/corretor/mensagens'], { queryParams: { conversa: c.id } });
      },
      error: (e: unknown) => {
        this.abrindoConversa.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }
}
