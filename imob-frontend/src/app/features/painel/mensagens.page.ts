import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, LucideAngularModule, MessageSquare, Send } from 'lucide-angular';
import { EMPTY, catchError, interval, map, switchMap } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { MensagemService } from '../../core/services/comunicacao.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { Conversa, Mensagem } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-mensagens-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Mensagens"
        [subtitulo]="usaChat() ? 'Converse sobre imóveis, visitas e propostas.' : ''"
      />

      @if (!usaChat()) {
        <app-empty-state
          titulo="As conversas são entre cliente e corretor"
          mensagem="O corretor responsável pelo seu imóvel acompanha os interessados e mantém você informado por notificações, visitas e propostas."
        >
          <a appButton variante="contorno" routerLink="/proprietario/notificacoes"
            >Ver notificações</a
          >
        </app-empty-state>
      } @else {
        <div class="chat card" [class.com-conversa]="selecionada()">
          <aside class="conversas" aria-label="Conversas">
            @if (conversas.carregando()) {
              <app-skeleton variante="texto" [linhas]="6" />
            } @else if (conversas.erro()) {
              <app-empty-state
                tipo="erro"
                titulo="Erro ao carregar"
                [mensagem]="conversas.erro()"
              />
            } @else {
              @for (c of conversas.valor(); track c.id) {
                <button
                  type="button"
                  class="conversa"
                  [class.ativa]="c.id === conversaId()"
                  (click)="abrir(c.id)"
                  [attr.aria-current]="c.id === conversaId() ? 'true' : null"
                >
                  <span class="avatar" aria-hidden="true">{{ inicial(outraParte(c)) }}</span>
                  <span class="conversa__texto">
                    <strong>{{ outraParte(c) }}</strong>
                    <span class="muted">{{ c.imovelTitulo ?? 'Atendimento geral' }}</span>
                  </span>
                  @if (c.naoLidas) {
                    <span class="badge" [attr.aria-label]="c.naoLidas + ' não lidas'">{{
                      c.naoLidas
                    }}</span>
                  }
                </button>
              } @empty {
                <app-empty-state
                  titulo="Nenhuma conversa"
                  [mensagem]="
                    ehCorretor()
                      ? 'Inicie uma conversa pela ficha do cliente.'
                      : 'Abra um imóvel e clique em “Falar com o corretor”.'
                  "
                />
              }
            }
          </aside>

          <section class="thread" aria-label="Mensagens da conversa">
            @if (selecionada(); as c) {
              <header class="thread__topo">
                <button
                  type="button"
                  class="voltar"
                  (click)="fechar()"
                  aria-label="Voltar para as conversas"
                >
                  <lucide-icon [img]="i.ArrowLeft" [size]="20" aria-hidden="true" />
                </button>
                <div>
                  <strong>{{ outraParte(c) }}</strong>
                  @if (c.imovelId) {
                    <a class="link imovel" [routerLink]="['/imoveis', c.imovelId]">{{
                      c.imovelTitulo
                    }}</a>
                  }
                </div>
              </header>
              <div class="mensagens" #rolagem aria-live="polite">
                @for (m of mensagens(); track m.id) {
                  <div class="msg" [class.minha]="m.remetenteId === meuId()">
                    <p>{{ m.conteudo }}</p>
                    <span class="hora">{{ m.enviadaEm | dataHora: 'dataHora' }}</span>
                  </div>
                } @empty {
                  <p class="muted vazio">Nenhuma mensagem ainda. Diga olá!</p>
                }
              </div>
              <form class="envio" [formGroup]="form" (ngSubmit)="enviar()">
                <label class="sr-only" for="msg-texto">Mensagem</label>
                <textarea
                  id="msg-texto"
                  class="textarea"
                  rows="2"
                  formControlName="conteudo"
                  maxlength="2000"
                  placeholder="Escreva sua mensagem"
                  (keydown.enter)="enviarComEnter($event)"
                ></textarea>
                <button appButton type="submit" [carregando]="enviando()" aria-label="Enviar">
                  <lucide-icon [img]="i.Send" [size]="18" aria-hidden="true" />
                </button>
              </form>
            } @else {
              <div class="sem-conversa">
                <lucide-icon [img]="i.MessageSquare" [size]="40" aria-hidden="true" />
                <p class="muted">Selecione uma conversa.</p>
              </div>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .chat {
      display: grid;
      padding: 0;
      overflow: hidden;
      height: calc(100dvh - 220px);
      min-height: 460px;
    }
    @media (min-width: 768px) {
      .chat {
        grid-template-columns: 300px 1fr;
      }
    }
    .conversas {
      overflow-y: auto;
      border-right: 1px solid var(--color-border);
    }
    .thread {
      display: none;
      flex-direction: column;
      min-height: 0;
    }
    @media (min-width: 768px) {
      .thread {
        display: flex;
      }
    }
    @media (max-width: 767px) {
      .com-conversa .conversas {
        display: none;
      }
      .com-conversa .thread {
        display: flex;
      }
    }
    .conversa {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      width: 100%;
      padding: var(--space-3) var(--space-4);
      border: none;
      border-bottom: 1px solid var(--color-border);
      background: none;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .conversa:hover {
      background: var(--color-surface);
    }
    .conversa.ativa {
      background: var(--color-light);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-navy);
      color: var(--color-on-dark);
      font-weight: 700;
    }
    .conversa__texto {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .conversa__texto .muted {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--font-size-sm);
    }
    .badge {
      min-width: 22px;
      padding: 0 6px;
      border-radius: var(--radius-pill);
      background: var(--color-primary);
      color: var(--color-on-dark);
      font-size: var(--font-size-xs);
      font-weight: 700;
      text-align: center;
    }
    .thread__topo {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--color-border);
    }
    .thread__topo div {
      display: flex;
      flex-direction: column;
    }
    .imovel {
      font-size: var(--font-size-sm);
    }
    .voltar {
      display: inline-flex;
      padding: var(--space-1);
      border: none;
      background: none;
      cursor: pointer;
    }
    @media (min-width: 768px) {
      .voltar {
        display: none;
      }
    }
    .mensagens {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding: var(--space-4);
      overflow-y: auto;
      background: var(--color-surface);
    }
    .msg {
      align-self: flex-start;
      max-width: 75%;
      padding: var(--space-2) var(--space-3);
      border-radius: 12px 12px 12px 4px;
      background: var(--color-bg);
      box-shadow: 0 1px 2px rgba(11, 31, 68, 0.08);
    }
    .msg.minha {
      align-self: flex-end;
      border-radius: 12px 12px 4px 12px;
      background: var(--color-primary);
      color: var(--color-on-dark);
    }
    .msg p {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .hora {
      display: block;
      margin-top: 2px;
      font-size: 0.7rem;
      opacity: 0.7;
    }
    .vazio {
      margin: auto;
    }
    .envio {
      display: flex;
      gap: var(--space-2);
      align-items: flex-end;
      padding: var(--space-3);
      border-top: 1px solid var(--color-border);
    }
    .envio .textarea {
      resize: none;
      min-height: 44px;
    }
    .sem-conversa {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--color-muted);
    }
  `,
})
export class MensagensPage {
  /** `?conversa=` abre uma conversa direto. */
  readonly conversa = input<string>();

  private readonly auth = inject(AuthService);
  private readonly servico = inject(MensagemService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);
  private readonly rolagem = viewChild<ElementRef<HTMLElement>>('rolagem');

  protected readonly i = { ArrowLeft, MessageSquare, Send };
  protected readonly ehCorretor = computed(() => this.auth.tem('CORRETOR'));
  protected readonly usaChat = computed(
    () => this.auth.tem('CLIENTE') || this.auth.tem('CORRETOR'),
  );
  protected readonly meuId = computed(() => this.auth.usuario()?.id);

  protected readonly conversas = carga(
    (ativo: boolean) => (ativo ? this.servico.conversas().pipe(map((p) => p.content)) : EMPTY),
    () => this.usaChat(),
  );
  protected readonly conversaId = signal<number | null>(null);
  protected readonly selecionada = computed(
    () => this.conversas.valor()?.find((c) => c.id === this.conversaId()) ?? null,
  );
  protected readonly mensagens = signal<Mensagem[]>([]);
  protected readonly enviando = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    conteudo: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() {
    effect(() => {
      const id = Number(this.conversa());
      untracked(() => this.conversaId.set(id || null));
    });
    effect(() => {
      const id = this.conversaId();
      untracked(() => this.carregarMensagens(id));
    });
    interval(10_000)
      .pipe(
        switchMap(() => {
          const id = this.conversaId();
          const ultima = this.mensagens().at(-1)?.id;
          // Uma falha pontual não pode encerrar o polling.
          return id
            ? this.servico.mensagens(id, ultima, true).pipe(catchError(() => EMPTY))
            : EMPTY;
        }),
        takeUntilDestroyed(),
      )
      .subscribe((novas) => {
        // A busca pode cruzar com o envio: ignora mensagens que já estão na tela.
        const ids = new Set(this.mensagens().map((m) => m.id));
        const ineditas = novas.filter((m) => !ids.has(m.id));
        if (ineditas.length) {
          this.mensagens.update((m) => [...m, ...ineditas]);
          this.rolarParaFim();
        }
      });
  }

  protected outraParte(c: Conversa): string {
    return (this.ehCorretor() ? c.clienteNome : c.corretorNome) ?? 'Equipe Imob+';
  }

  protected inicial(nome: string): string {
    return nome.trim()[0]?.toUpperCase() ?? '?';
  }

  protected abrir(id: number): void {
    void this.router.navigate([], { queryParams: { conversa: id }, replaceUrl: true });
  }

  protected fechar(): void {
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  private carregarMensagens(id: number | null): void {
    this.mensagens.set([]);
    if (!id) {
      return;
    }
    this.servico.mensagens(id).subscribe({
      next: (m) => {
        if (this.conversaId() !== id) {
          return; // o usuário já abriu outra conversa
        }
        this.mensagens.set(m);
        this.rolarParaFim();
        this.servico.marcarLidas(id).subscribe({
          next: () =>
            this.conversas.definir(
              (this.conversas.valor() ?? []).map((c) => (c.id === id ? { ...c, naoLidas: 0 } : c)),
            ),
        });
      },
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }

  protected enviarComEnter(evento: Event): void {
    const teclado = evento as KeyboardEvent;
    if (!teclado.shiftKey) {
      teclado.preventDefault();
      this.enviar();
    }
  }

  protected enviar(): void {
    const id = this.conversaId();
    const conteudo = this.form.getRawValue().conteudo.trim();
    if (!id || !conteudo || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.servico.enviar(id, conteudo).subscribe({
      next: (m) => {
        this.enviando.set(false);
        this.form.reset();
        this.mensagens.update((lista) => [...lista, m]);
        this.rolarParaFim();
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }

  private rolarParaFim(): void {
    setTimeout(() => {
      const el = this.rolagem()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
