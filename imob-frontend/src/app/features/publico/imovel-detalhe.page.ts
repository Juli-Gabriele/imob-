import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  Bath,
  BedDouble,
  CalendarDays,
  Car,
  Check,
  FileText,
  Heart,
  LucideAngularModule,
  MapPin,
  MessageSquare,
  Ruler,
  ShieldCheck,
} from 'lucide-angular';
import { of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { MensagemService } from '../../core/services/comunicacao.service';
import { FavoritarService } from '../../core/services/favoritar.service';
import { ImovelService } from '../../core/services/imovel.service';
import { PropostaService, VisitaService } from '../../core/services/negocio.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ImageGalleryComponent } from '../../shared/components/image-gallery/image-gallery.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Finalidade, HorarioLivre, TipoProposta } from '../../shared/models';
import { AreaPipe } from '../../shared/pipes/area.pipe';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { rotuloStatus } from '../../shared/models/status-labels';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';

function hojeMais(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-imovel-detalhe-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ImageGalleryComponent,
    ModalComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    AreaPipe,
    DataHoraPipe,
    MoedaBrlPipe,
  ],
  template: `
    <div class="container pagina">
      @if (dados.carregando()) {
        <app-skeleton variante="bloco" [altura]="420" />
        <app-skeleton variante="texto" [linhas]="6" />
      } @else if (dados.erro()) {
        <app-empty-state tipo="erro" titulo="Imóvel não encontrado" [mensagem]="dados.erro()">
          <a appButton variante="contorno" routerLink="/imoveis">Voltar para a busca</a>
        </app-empty-state>
      } @else if (dados.valor(); as im) {
        <nav class="migalhas" aria-label="Você está em">
          <a routerLink="/">Início</a> / <a routerLink="/imoveis">Imóveis</a> /
          <span aria-current="page">{{ im.titulo }}</span>
        </nav>

        <app-image-gallery [imagens]="galeria()" />

        <div class="layout">
          <article class="principal">
            <header>
              <div class="selos">
                <span class="tipo">{{ im.tipo.nome }}</span>
                @if (im.venda) {
                  <app-status-badge
                    [status]="im.dispVenda"
                    [texto]="'Venda: ' + rotuloDisp(im.dispVenda)"
                  />
                }
                @if (im.aluguel) {
                  <app-status-badge
                    [status]="im.dispAluguel"
                    [texto]="'Aluguel: ' + rotuloDisp(im.dispAluguel)"
                  />
                }
              </div>
              <h1>{{ im.titulo }}</h1>
              <p class="local">
                <lucide-icon [img]="i.MapPin" [size]="18" aria-hidden="true" />
                <span>
                  @if (im.localizacao.completa && im.localizacao.logradouro) {
                    {{ im.localizacao.logradouro
                    }}{{ im.localizacao.numero ? ', ' + im.localizacao.numero : '' }} -
                  }
                  {{ im.localizacao.bairro }}, {{ im.localizacao.cidade }} - {{ im.localizacao.uf }}
                </span>
              </p>
            </header>

            <ul class="numeros" aria-label="Características principais">
              <li>
                <lucide-icon [img]="i.Ruler" [size]="22" aria-hidden="true" /><strong>{{
                  im.areaTotal | area
                }}</strong
                ><span>Área total</span>
              </li>
              <li>
                <lucide-icon [img]="i.BedDouble" [size]="22" aria-hidden="true" /><strong>{{
                  im.quartos
                }}</strong
                ><span
                  >{{ im.quartos === 1 ? 'Quarto' : 'Quartos'
                  }}{{
                    im.suites ? ' (' + im.suites + (im.suites > 1 ? ' suítes)' : ' suíte)') : ''
                  }}</span
                >
              </li>
              <li>
                <lucide-icon [img]="i.Bath" [size]="22" aria-hidden="true" /><strong>{{
                  im.banheiros
                }}</strong
                ><span>{{ im.banheiros === 1 ? 'Banheiro' : 'Banheiros' }}</span>
              </li>
              <li>
                <lucide-icon [img]="i.Car" [size]="22" aria-hidden="true" /><strong>{{
                  im.vagas
                }}</strong
                ><span>{{ im.vagas === 1 ? 'Vaga' : 'Vagas' }}</span>
              </li>
            </ul>

            <section class="bloco">
              <h2>Descrição</h2>
              <p class="descricao">
                {{ im.descricao || 'O anunciante ainda não incluiu uma descrição.' }}
              </p>
            </section>

            @if (im.caracteristicas.length) {
              <section class="bloco">
                <h2>Características</h2>
                <ul class="caracteristicas">
                  @for (c of im.caracteristicas; track c.id) {
                    <li>
                      <lucide-icon [img]="i.Check" [size]="16" aria-hidden="true" /> {{ c.nome }}
                    </li>
                  }
                </ul>
              </section>
            }

            <section class="bloco">
              <h2>Localização</h2>
              <div class="mapa">
                <lucide-icon [img]="i.MapPin" [size]="32" aria-hidden="true" />
                <p>
                  <strong>{{ im.localizacao.bairro }}</strong
                  >, {{ im.localizacao.cidade }} - {{ im.localizacao.uf }}
                </p>
                @if (!im.localizacao.completa) {
                  <p class="muted">O endereço completo é liberado após a confirmação da visita.</p>
                }
              </div>
            </section>
          </article>

          <aside class="lateral">
            <div class="card preco">
              @if (im.venda && im.precoVenda) {
                <p class="rotulo">Venda</p>
                <p class="valor">{{ im.precoVenda | moedaBrl: true }}</p>
              }
              @if (im.aluguel && im.valorAluguel) {
                <p class="rotulo">Aluguel</p>
                <p class="valor">{{ im.valorAluguel | moedaBrl: true }}<small>/mês</small></p>
              }
              <dl class="custos">
                <div>
                  <dt>Condomínio</dt>
                  <dd>{{ im.condominio ? (im.condominio | moedaBrl: true) : 'Isento' }}</dd>
                </div>
                <div>
                  <dt>IPTU (anual)</dt>
                  <dd>{{ im.iptu ? (im.iptu | moedaBrl: true) : '—' }}</dd>
                </div>
              </dl>

              @if (podeNegociar()) {
                <div class="acoes">
                  <button appButton type="button" [bloco]="true" (click)="abrirVisita()">
                    <lucide-icon [img]="i.CalendarDays" [size]="18" aria-hidden="true" /> Agendar
                    visita
                  </button>
                  <button
                    appButton
                    type="button"
                    variante="secundario"
                    [bloco]="true"
                    (click)="abrirProposta()"
                  >
                    <lucide-icon [img]="i.FileText" [size]="18" aria-hidden="true" /> Fazer proposta
                  </button>
                  <button
                    appButton
                    type="button"
                    variante="contorno"
                    [bloco]="true"
                    [carregando]="iniciandoConversa()"
                    (click)="conversar()"
                  >
                    <lucide-icon [img]="i.MessageSquare" [size]="18" aria-hidden="true" /> Falar com
                    o corretor
                  </button>
                  <button
                    appButton
                    type="button"
                    variante="fantasma"
                    [bloco]="true"
                    (click)="favoritos.alternar(im)"
                    [attr.aria-pressed]="favoritos.ids().has(im.id)"
                  >
                    <lucide-icon
                      [img]="i.Heart"
                      [size]="18"
                      aria-hidden="true"
                      [class.cheio]="favoritos.ids().has(im.id)"
                    />
                    {{
                      favoritos.ids().has(im.id) ? 'Salvo nos favoritos' : 'Salvar nos favoritos'
                    }}
                  </button>
                </div>
              } @else {
                <p class="aviso">
                  {{
                    gerencia()
                      ? 'Você gerencia este imóvel.'
                      : 'Visitas, propostas e favoritos são feitos por contas de cliente.'
                  }}
                </p>
              }
            </div>

            <div class="card corretor">
              <lucide-icon [img]="i.ShieldCheck" [size]="24" aria-hidden="true" />
              <div>
                <strong>{{ im.corretorNome ?? 'Equipe Imob+' }}</strong>
                <p class="muted">
                  {{ im.corretorNome ? 'Corretor responsável' : 'Atendimento pela plataforma' }}
                </p>
              </div>
            </div>
            @if (im.publicadoEm) {
              <p class="muted publicado">Publicado {{ im.publicadoEm | dataHora: 'relativo' }}</p>
            }
          </aside>
        </div>

        <app-modal titulo="Agendar visita" [(aberto)]="visitaAberta">
          <form
            id="form-visita"
            class="stack"
            [formGroup]="formVisita"
            (ngSubmit)="solicitarVisita()"
          >
            @if (im.venda && im.aluguel) {
              <app-form-field label="Interesse" fieldId="visita-finalidade">
                <select id="visita-finalidade" class="native-select" formControlName="finalidade">
                  <option value="VENDA">Comprar</option>
                  <option value="ALUGUEL">Alugar</option>
                </select>
              </app-form-field>
            }
            <app-form-field
              label="Data"
              fieldId="visita-data"
              [control]="formVisita.controls.data"
              [obrigatorio]="true"
              hint="Segunda a sábado, das 8h às 18h."
            >
              <input
                id="visita-data"
                class="input"
                type="date"
                formControlName="data"
                [min]="dataMin"
                [max]="dataMax"
                (change)="escolherData()"
              />
            </app-form-field>
            @if (dataVisita()) {
              <fieldset class="horarios">
                <legend>Horários livres</legend>
                @if (horarios.carregando()) {
                  <app-skeleton variante="texto" [linhas]="2" />
                } @else if (horarios.valor()?.length) {
                  <div class="horarios__lista">
                    @for (h of horarios.valor(); track h.inicio) {
                      <label class="horario" [class.selecionado]="inicioEscolhido() === h.inicio">
                        <input
                          type="radio"
                          formControlName="inicio"
                          [value]="h.inicio"
                          class="sr-only"
                        />
                        {{ h.inicio | dataHora: 'hora' }}
                      </label>
                    }
                  </div>
                } @else {
                  <p class="muted">Nenhum horário livre nesta data. Escolha outro dia.</p>
                }
              </fieldset>
            }
            <app-form-field label="Observações (opcional)" fieldId="visita-obs">
              <textarea
                id="visita-obs"
                class="textarea"
                rows="3"
                formControlName="observacoes"
                maxlength="500"
              ></textarea>
            </app-form-field>
          </form>
          <ng-container modal-rodape>
            <button appButton type="button" variante="fantasma" (click)="visitaAberta.set(false)">
              Cancelar
            </button>
            <button
              appButton
              type="submit"
              form="form-visita"
              [carregando]="enviando()"
              [desabilitado]="!inicioEscolhido()"
            >
              Solicitar visita
            </button>
          </ng-container>
        </app-modal>

        <app-modal titulo="Fazer proposta" [(aberto)]="propostaAberta">
          <form
            id="form-proposta"
            class="stack"
            [formGroup]="formProposta"
            (ngSubmit)="enviarProposta()"
          >
            @if (im.venda && im.aluguel) {
              <app-form-field label="Tipo" fieldId="proposta-tipo">
                <select id="proposta-tipo" class="native-select" formControlName="tipo">
                  <option value="COMPRA">Compra</option>
                  <option value="ALUGUEL">Aluguel</option>
                </select>
              </app-form-field>
            }
            <app-form-field
              label="Valor oferecido (R$)"
              fieldId="proposta-valor"
              [control]="formProposta.controls.valor"
              [obrigatorio]="true"
              [hint]="'Valor anunciado: ' + (valorAnunciado() | moedaBrl: true)"
            >
              <input
                id="proposta-valor"
                class="input"
                type="number"
                min="1"
                step="100"
                inputmode="numeric"
                formControlName="valor"
              />
            </app-form-field>
            <app-form-field label="Forma de pagamento" fieldId="proposta-pagamento">
              <input
                id="proposta-pagamento"
                class="input"
                formControlName="formaPagamento"
                placeholder="Ex.: financiamento, à vista, caução"
              />
            </app-form-field>
            <app-form-field label="Condições (opcional)" fieldId="proposta-condicoes">
              <textarea
                id="proposta-condicoes"
                class="textarea"
                rows="3"
                formControlName="condicoes"
                maxlength="1000"
              ></textarea>
            </app-form-field>
            <app-form-field label="Validade" fieldId="proposta-validade">
              <select id="proposta-validade" class="native-select" formControlName="validadeDias">
                @for (d of [3, 7, 15, 30]; track d) {
                  <option [ngValue]="d">{{ d }} dias</option>
                }
              </select>
            </app-form-field>
          </form>
          <ng-container modal-rodape>
            <button appButton type="button" variante="fantasma" (click)="propostaAberta.set(false)">
              Cancelar
            </button>
            <button appButton type="submit" form="form-proposta" [carregando]="enviando()">
              Enviar proposta
            </button>
          </ng-container>
        </app-modal>
      }
    </div>
  `,
  styles: `
    .pagina {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      padding-top: var(--space-5);
      padding-bottom: var(--space-7);
    }
    .migalhas {
      font-size: var(--font-size-sm);
      color: var(--color-muted);
    }
    .migalhas a {
      color: var(--color-primary);
    }
    .layout {
      display: grid;
      gap: var(--space-6);
    }
    @media (min-width: 1024px) {
      .layout {
        grid-template-columns: 1fr 360px;
        align-items: start;
      }
    }
    .principal {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      min-width: 0;
    }
    .selos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }
    .tipo {
      padding: 2px var(--space-3);
      border-radius: var(--radius-pill);
      background: var(--color-navy);
      color: var(--color-on-dark);
      font-size: var(--font-size-xs);
      font-weight: 700;
      text-transform: uppercase;
    }
    h1 {
      margin: var(--space-3) 0 var(--space-2);
      font-size: clamp(1.5rem, 3vw, 2.1rem);
      color: var(--color-navy);
      line-height: 1.2;
    }
    .local {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      margin: 0;
      color: var(--color-muted);
    }
    .numeros {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (min-width: 576px) {
      .numeros {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .numeros li {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: var(--space-4);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
    }
    .numeros lucide-icon {
      color: var(--color-primary);
    }
    .numeros strong {
      font-size: var(--font-size-lg);
      color: var(--color-navy);
    }
    .numeros span {
      font-size: var(--font-size-sm);
      color: var(--color-muted);
    }
    .bloco h2 {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-xl);
      color: var(--color-navy);
    }
    .descricao {
      margin: 0;
      white-space: pre-line;
    }
    .caracteristicas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .caracteristicas li {
      display: flex;
      gap: var(--space-2);
      align-items: center;
    }
    .caracteristicas lucide-icon {
      color: var(--color-success);
    }
    .mapa {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-1);
      min-height: 200px;
      padding: var(--space-5);
      border-radius: var(--radius-card);
      text-align: center;
      background: linear-gradient(135deg, var(--color-light), var(--color-primary-soft));
      color: var(--color-navy);
    }
    .mapa p {
      margin: 0;
    }
    .lateral {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    @media (min-width: 1024px) {
      .lateral {
        position: sticky;
        top: calc(var(--header-height) + var(--space-4));
      }
    }
    .preco {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
    .rotulo {
      margin: 0;
      font-size: var(--font-size-xs);
      font-weight: 700;
      text-transform: uppercase;
      color: var(--color-muted);
    }
    .valor {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-2xl);
      font-weight: 800;
      color: var(--color-primary);
    }
    .valor small {
      font-size: var(--font-size-sm);
      font-weight: 500;
      color: var(--color-muted);
    }
    .custos {
      display: grid;
      gap: var(--space-1);
      margin: 0 0 var(--space-3);
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border);
      font-size: var(--font-size-sm);
    }
    .custos div {
      display: flex;
      justify-content: space-between;
    }
    .custos dt {
      color: var(--color-muted);
    }
    .custos dd {
      margin: 0;
      font-weight: 600;
    }
    .acoes {
      display: grid;
      gap: var(--space-2);
    }
    .cheio {
      fill: currentColor;
      color: var(--color-danger);
    }
    .aviso {
      margin: 0;
      padding: var(--space-3);
      border-radius: var(--radius-field);
      background: var(--color-light);
      font-size: var(--font-size-sm);
    }
    .corretor {
      display: flex;
      gap: var(--space-3);
      align-items: center;
    }
    .corretor lucide-icon {
      color: var(--color-primary);
    }
    .corretor p {
      margin: 0;
      font-size: var(--font-size-sm);
    }
    .publicado {
      margin: 0;
      font-size: var(--font-size-sm);
      text-align: center;
    }
    .horarios {
      margin: 0;
      padding: 0;
      border: none;
    }
    .horarios__lista {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
      gap: var(--space-2);
    }
    .horario {
      padding: var(--space-2);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-field);
      text-align: center;
      cursor: pointer;
      font-weight: 600;
    }
    .horario:hover {
      border-color: var(--color-primary);
    }
    .horario.selecionado {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-on-dark);
    }
    .horario:has(input:focus-visible) {
      box-shadow: var(--focus-ring);
    }
  `,
})
export class ImovelDetalhePage {
  readonly id = input.required<string>();

  protected readonly auth = inject(AuthService);
  protected readonly favoritos = inject(FavoritarService);
  private readonly imoveis = inject(ImovelService);
  private readonly visitas = inject(VisitaService);
  private readonly propostas = inject(PropostaService);
  private readonly mensagens = inject(MensagemService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly i = {
    Bath,
    BedDouble,
    CalendarDays,
    Car,
    Check,
    FileText,
    Heart,
    MapPin,
    MessageSquare,
    Ruler,
    ShieldCheck,
  };
  protected readonly dataMin = hojeMais(0);
  protected readonly dataMax = hojeMais(60);

  protected readonly dados = carga(
    (id: number) => this.imoveis.detalhe(id),
    () => Number(this.id()),
  );
  protected readonly galeria = computed(() => {
    const im = this.dados.valor();
    return (im?.imagens ?? [])
      .slice()
      .sort((a, b) => Number(b.capa) - Number(a.capa) || a.ordem - b.ordem)
      .map((img, n) => ({ url: img.url, alt: `${im?.titulo} — foto ${n + 1}` }));
  });
  protected readonly gerencia = computed(() => {
    const im = this.dados.valor();
    const u = this.auth.usuario();
    return (
      !!im &&
      !!u &&
      (im.proprietarioId === u.id || im.corretorId === u.id || this.auth.tem('ADMIN'))
    );
  });
  /** Visitante vê os botões (e vai para o login); entre os logados, só cliente negocia. */
  protected readonly podeNegociar = computed(
    () => !this.auth.logado() || (this.auth.tem('CLIENTE') && !this.gerencia()),
  );

  protected readonly visitaAberta = signal(false);
  protected readonly propostaAberta = signal(false);
  protected readonly enviando = signal(false);
  protected readonly iniciandoConversa = signal(false);
  protected readonly dataVisita = signal('');

  protected readonly formVisita = this.fb.group({
    finalidade: this.fb.control<Finalidade>('VENDA'),
    data: this.fb.control('', Validators.required),
    inicio: this.fb.control('', Validators.required),
    observacoes: this.fb.control(''),
  });
  protected readonly horarios = carga(
    (data: string) =>
      data ? this.visitas.horariosLivres(Number(this.id()), data) : of<HorarioLivre[]>([]),
    () => this.dataVisita(),
  );

  protected readonly formProposta = this.fb.group({
    tipo: this.fb.control<TipoProposta>('COMPRA'),
    valor: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    formaPagamento: this.fb.control(''),
    condicoes: this.fb.control(''),
    validadeDias: this.fb.control(7),
  });
  protected readonly inicioEscolhido = toSignal(this.formVisita.controls.inicio.valueChanges, {
    initialValue: '',
  });
  private readonly tipoProposta = toSignal(this.formProposta.controls.tipo.valueChanges, {
    initialValue: 'COMPRA' as TipoProposta,
  });
  protected readonly valorAnunciado = computed(() => {
    const im = this.dados.valor();
    return this.tipoProposta() === 'ALUGUEL' ? im?.valorAluguel : im?.precoVenda;
  });

  protected rotuloDisp(status?: string): string {
    return status ? rotuloStatus(status).label.toLowerCase() : '—';
  }

  protected escolherData(): void {
    this.formVisita.controls.inicio.setValue('');
    this.dataVisita.set(this.formVisita.controls.data.value);
  }

  private exigirLogin(): boolean {
    if (!this.auth.logado()) {
      this.toast.info('Entre ou crie sua conta de cliente para continuar.');
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return false;
    }
    return true;
  }

  protected abrirVisita(): void {
    if (!this.exigirLogin()) {
      return;
    }
    const im = this.dados.valor();
    this.formVisita.reset({
      finalidade: im?.venda ? 'VENDA' : 'ALUGUEL',
      data: '',
      inicio: '',
      observacoes: '',
    });
    this.dataVisita.set('');
    this.visitaAberta.set(true);
  }

  protected solicitarVisita(): void {
    if (this.formVisita.invalid) {
      this.formVisita.markAllAsTouched();
      return;
    }
    const v = this.formVisita.getRawValue();
    this.enviando.set(true);
    this.visitas
      .solicitar({
        propertyId: Number(this.id()),
        finalidade: v.finalidade,
        inicio: v.inicio,
        observacoes: v.observacoes || undefined,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.visitaAberta.set(false);
          this.toast.sucesso(
            'O corretor vai confirmar o horário. Acompanhe em "Minhas visitas".',
            'Visita solicitada',
          );
        },
        error: (e: unknown) => {
          this.enviando.set(false);
          this.toast.erro(mensagemDeErro(e));
        },
      });
  }

  protected abrirProposta(): void {
    if (!this.exigirLogin()) {
      return;
    }
    const im = this.dados.valor();
    const tipo: TipoProposta = im?.venda ? 'COMPRA' : 'ALUGUEL';
    this.formProposta.reset({
      tipo,
      valor: (tipo === 'COMPRA' ? im?.precoVenda : im?.valorAluguel) ?? null,
      formaPagamento: '',
      condicoes: '',
      validadeDias: 7,
    });
    this.propostaAberta.set(true);
  }

  protected enviarProposta(): void {
    if (this.formProposta.invalid) {
      this.formProposta.markAllAsTouched();
      return;
    }
    const v = this.formProposta.getRawValue();
    this.enviando.set(true);
    this.propostas
      .enviar({
        propertyId: Number(this.id()),
        tipo: v.tipo,
        valor: Number(v.valor),
        formaPagamento: v.formaPagamento || undefined,
        condicoes: v.condicoes || undefined,
        validadeDias: v.validadeDias,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.propostaAberta.set(false);
          this.toast.sucesso('Acompanhe o andamento em "Minhas propostas".', 'Proposta enviada');
        },
        error: (e: unknown) => {
          this.enviando.set(false);
          this.toast.erro(mensagemDeErro(e));
        },
      });
  }

  protected conversar(): void {
    if (!this.exigirLogin()) {
      return;
    }
    this.iniciandoConversa.set(true);
    this.mensagens.iniciar({ propertyId: Number(this.id()) }).subscribe({
      next: (c) => {
        this.iniciandoConversa.set(false);
        void this.router.navigate(['/cliente/mensagens'], { queryParams: { conversa: c.id } });
      },
      error: (e: unknown) => {
        this.iniciandoConversa.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }
}
