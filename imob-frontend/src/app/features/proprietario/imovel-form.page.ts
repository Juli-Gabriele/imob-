import { AsyncPipe } from '@angular/common';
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
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Check, LucideAngularModule, Star, Trash2 } from 'lucide-angular';
import { Observable, concatMap, from, map, of, switchMap, tap, toArray } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { CatalogoService } from '../../core/services/catalogo.service';
import { MensagemService } from '../../core/services/comunicacao.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { ImovelService } from '../../core/services/imovel.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import {
  ArquivoSelecionado,
  FileUploadComponent,
} from '../../shared/components/file-upload/file-upload.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { ImagemImovel, ImovelDetalhe, ImovelRequest } from '../../shared/models';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { somenteDigitos } from '../../shared/validators/documentos';
import { cepValidator } from '../../shared/validators/validators';
import { carga } from '../../shared/utils/carga';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

const PASSOS = ['Dados básicos', 'Localização', 'Detalhes', 'Fotos', 'Revisão'] as const;
const UFS =
  'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const num = (v: number | null = null, ...validadores: ValidatorFn[]) =>
  new FormControl<number | null>(v, validadores);

@Component({
  selector: 'app-imovel-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    ReactiveFormsModule,
    LucideAngularModule,
    ButtonComponent,
    FileUploadComponent,
    FormFieldComponent,
    PageHeaderComponent,
    SkeletonComponent,
    MoedaBrlPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        [titulo]="editando() ? 'Editar imóvel' : 'Cadastrar imóvel'"
        subtitulo="Preencha os dados com atenção: o anúncio passa pela revisão da equipe antes de ser publicado."
        [migalhas]="[
          { label: 'Meus imóveis', link: '/proprietario/imoveis' },
          { label: editando() ? 'Editar' : 'Novo' },
        ]"
      />

      @if (original.carregando() && editando()) {
        <app-skeleton variante="bloco" [altura]="420" />
      } @else {
        @if (original.valor()?.motivoRejeicao; as motivo) {
          <p class="alerta-erro" role="status"><strong>Motivo da rejeição:</strong> {{ motivo }}</p>
        }

        <ol class="passos" aria-label="Passos do cadastro">
          @for (p of passos; track p; let idx = $index) {
            <li
              [class.feito]="idx < passo()"
              [class.atual]="idx === passo()"
              [attr.aria-current]="idx === passo() ? 'step' : null"
            >
              <button
                type="button"
                (click)="irPara(idx)"
                [disabled]="idx > passo() && !passoValido(passo())"
              >
                <span class="bolinha">
                  @if (idx < passo()) {
                    <lucide-icon [img]="i.Check" [size]="14" aria-hidden="true" />
                  } @else {
                    {{ idx + 1 }}
                  }
                </span>
                <span class="rotulo">{{ p }}</span>
              </button>
            </li>
          }
        </ol>

        <form class="card stack" [formGroup]="form" (ngSubmit)="avancar()" novalidate>
          @switch (passo()) {
            @case (0) {
              <h2 class="secao-titulo">Dados básicos</h2>
              <div class="grid grid--2">
                <app-form-field
                  label="Tipo de imóvel"
                  fieldId="im-tipo"
                  [control]="form.controls.tipoId"
                  [obrigatorio]="true"
                >
                  <select id="im-tipo" class="native-select" formControlName="tipoId">
                    <option [ngValue]="null" disabled>Selecione</option>
                    @for (t of tipos.valor(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nome }}</option>
                    }
                  </select>
                </app-form-field>
                <app-form-field
                  label="Título do anúncio"
                  fieldId="im-titulo"
                  [control]="form.controls.titulo"
                  [obrigatorio]="true"
                  hint="Ex.: Apartamento com varanda perto do metrô"
                >
                  <input id="im-titulo" class="input" formControlName="titulo" maxlength="120" />
                </app-form-field>
              </div>
              <app-form-field
                label="Corretor responsável"
                fieldId="im-corretor"
                [control]="form.controls.corretorId"
                [obrigatorio]="true"
                hint="O corretor que vai cuidar do seu imóvel: visitas, propostas e negociações."
              >
                <select id="im-corretor" class="native-select" formControlName="corretorId">
                  <option [ngValue]="null" disabled>Selecione</option>
                  @for (c of corretores.valor(); track c.id) {
                    <option [ngValue]="c.id">
                      {{ c.nome }} · CRECI {{ c.creci }}/{{ c.creciUf }}
                    </option>
                  }
                </select>
              </app-form-field>
              <app-form-field
                label="Descrição"
                fieldId="im-desc"
                [control]="form.controls.descricao"
              >
                <textarea
                  id="im-desc"
                  class="textarea"
                  rows="5"
                  formControlName="descricao"
                  maxlength="4000"
                ></textarea>
              </app-form-field>
              <fieldset class="finalidades">
                <legend>Finalidade <span class="obrigatorio">*</span></legend>
                <label class="checkbox"
                  ><input type="checkbox" formControlName="venda" /> Venda</label
                >
                <label class="checkbox"
                  ><input type="checkbox" formControlName="aluguel" /> Aluguel</label
                >
              </fieldset>
              @if (semFinalidade()) {
                <p class="texto-erro">Escolha venda, aluguel ou ambos.</p>
              }
              <div class="grid grid--4">
                @if (venda()) {
                  <app-form-field
                    label="Preço de venda (R$)"
                    fieldId="im-pv"
                    [control]="form.controls.precoVenda"
                    [obrigatorio]="true"
                  >
                    <input
                      id="im-pv"
                      class="input"
                      type="number"
                      min="1"
                      step="1000"
                      formControlName="precoVenda"
                    />
                  </app-form-field>
                }
                @if (aluguel()) {
                  <app-form-field
                    label="Aluguel mensal (R$)"
                    fieldId="im-va"
                    [control]="form.controls.valorAluguel"
                    [obrigatorio]="true"
                  >
                    <input
                      id="im-va"
                      class="input"
                      type="number"
                      min="1"
                      step="50"
                      formControlName="valorAluguel"
                    />
                  </app-form-field>
                }
                <app-form-field label="Condomínio (R$)" fieldId="im-cond">
                  <input
                    id="im-cond"
                    class="input"
                    type="number"
                    min="0"
                    step="10"
                    formControlName="condominio"
                  />
                </app-form-field>
                <app-form-field label="IPTU anual (R$)" fieldId="im-iptu">
                  <input
                    id="im-iptu"
                    class="input"
                    type="number"
                    min="0"
                    step="10"
                    formControlName="iptu"
                  />
                </app-form-field>
              </div>
            }
            @case (1) {
              <h2 class="secao-titulo">Localização</h2>
              <p class="alerta-info">
                Na busca pública aparecem só o bairro e a cidade. O endereço completo é liberado
                para quem tem visita confirmada.
              </p>
              <div class="grid grid--4">
                <app-form-field
                  label="CEP"
                  fieldId="im-cep"
                  [control]="form.controls.cep"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-cep"
                    class="input"
                    formControlName="cep"
                    inputmode="numeric"
                    placeholder="00000-000"
                  />
                </app-form-field>
                <app-form-field
                  label="Cidade"
                  fieldId="im-cidade"
                  [control]="form.controls.cidade"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-cidade"
                    class="input"
                    formControlName="cidade"
                    autocomplete="address-level2"
                  />
                </app-form-field>
                <app-form-field
                  label="UF"
                  fieldId="im-uf"
                  [control]="form.controls.uf"
                  [obrigatorio]="true"
                >
                  <select id="im-uf" class="native-select" formControlName="uf">
                    <option value="" disabled>Selecione</option>
                    @for (uf of ufs; track uf) {
                      <option [value]="uf">{{ uf }}</option>
                    }
                  </select>
                </app-form-field>
                <app-form-field
                  label="Bairro"
                  fieldId="im-bairro"
                  [control]="form.controls.bairro"
                  [obrigatorio]="true"
                >
                  <input id="im-bairro" class="input" formControlName="bairro" />
                </app-form-field>
              </div>
              <div class="grid grid--3">
                <app-form-field
                  label="Logradouro"
                  fieldId="im-log"
                  [control]="form.controls.logradouro"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-log"
                    class="input"
                    formControlName="logradouro"
                    autocomplete="address-line1"
                  />
                </app-form-field>
                <app-form-field label="Número" fieldId="im-num">
                  <input id="im-num" class="input" formControlName="numero" />
                </app-form-field>
                <app-form-field label="Complemento" fieldId="im-comp">
                  <input id="im-comp" class="input" formControlName="complemento" />
                </app-form-field>
              </div>
            }
            @case (2) {
              <h2 class="secao-titulo">Detalhes</h2>
              <div class="grid grid--3">
                <app-form-field
                  label="Área total (m²)"
                  fieldId="im-at"
                  [control]="form.controls.areaTotal"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-at"
                    class="input"
                    type="number"
                    min="1"
                    formControlName="areaTotal"
                  />
                </app-form-field>
                <app-form-field label="Área construída (m²)" fieldId="im-ac">
                  <input
                    id="im-ac"
                    class="input"
                    type="number"
                    min="0"
                    formControlName="areaConstruida"
                  />
                </app-form-field>
                <app-form-field
                  label="Quartos"
                  fieldId="im-q"
                  [control]="form.controls.quartos"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-q"
                    class="input"
                    type="number"
                    min="0"
                    max="50"
                    formControlName="quartos"
                  />
                </app-form-field>
                <app-form-field label="Suítes" fieldId="im-s" [control]="form.controls.suites">
                  <input
                    id="im-s"
                    class="input"
                    type="number"
                    min="0"
                    max="50"
                    formControlName="suites"
                  />
                </app-form-field>
                <app-form-field
                  label="Banheiros"
                  fieldId="im-b"
                  [control]="form.controls.banheiros"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-b"
                    class="input"
                    type="number"
                    min="0"
                    max="50"
                    formControlName="banheiros"
                  />
                </app-form-field>
                <app-form-field
                  label="Vagas"
                  fieldId="im-v"
                  [control]="form.controls.vagas"
                  [obrigatorio]="true"
                >
                  <input
                    id="im-v"
                    class="input"
                    type="number"
                    min="0"
                    max="50"
                    formControlName="vagas"
                  />
                </app-form-field>
              </div>
              <fieldset class="lista-checks">
                <legend>Características</legend>
                @for (c of caracteristicas.valor(); track c.id) {
                  <label class="checkbox"
                    ><input
                      type="checkbox"
                      [checked]="selecionadas().includes(c.id)"
                      (change)="alternarCaracteristica(c.id)"
                    />
                    {{ c.nome }}</label
                  >
                }
              </fieldset>
            }
            @case (3) {
              <h2 class="secao-titulo">Fotos</h2>
              <p class="muted">
                Pelo menos 1 foto é obrigatória para enviar para aprovação. Até 20 fotos de 5 MB
                (JPG, PNG ou WebP).
              </p>
              @if (imagensAtuais().length) {
                <ul class="atuais">
                  @for (img of imagensAtuais(); track img.id) {
                    <li [class.capa]="img.capa">
                      <img [src]="img.url | foto | async" alt="" />
                      <div class="atuais__acoes">
                        @if (img.capa) {
                          <span class="selo-capa">Capa</span>
                        } @else {
                          <button
                            type="button"
                            (click)="definirCapa(img)"
                            aria-label="Usar como capa"
                          >
                            <lucide-icon [img]="i.Star" [size]="16" aria-hidden="true" />
                          </button>
                        }
                        <button
                          type="button"
                          (click)="removerImagem(img)"
                          aria-label="Remover foto"
                        >
                          <lucide-icon [img]="i.Trash2" [size]="16" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  }
                </ul>
              }
              <app-file-upload
                inputId="im-fotos"
                [jaExistentes]="imagensAtuais().length"
                (arquivosChange)="novasFotos.set($event)"
              />
            }
            @case (4) {
              <h2 class="secao-titulo">Revisão</h2>
              <dl class="dl-grid">
                <div>
                  <dt>Título</dt>
                  <dd>{{ form.controls.titulo.value }}</dd>
                </div>
                <div>
                  <dt>Tipo</dt>
                  <dd>{{ nomeTipo() }}</dd>
                </div>
                <div>
                  <dt>Corretor responsável</dt>
                  <dd>{{ nomeCorretor() }}</dd>
                </div>
                <div>
                  <dt>Finalidade</dt>
                  <dd>
                    {{ venda() && aluguel() ? 'Venda e aluguel' : venda() ? 'Venda' : 'Aluguel' }}
                  </dd>
                </div>
                @if (venda()) {
                  <div>
                    <dt>Venda</dt>
                    <dd>{{ form.controls.precoVenda.value | moedaBrl: true }}</dd>
                  </div>
                }
                @if (aluguel()) {
                  <div>
                    <dt>Aluguel</dt>
                    <dd>{{ form.controls.valorAluguel.value | moedaBrl: true }}</dd>
                  </div>
                }
                <div>
                  <dt>Endereço</dt>
                  <dd>
                    {{ form.controls.logradouro.value }} {{ form.controls.numero.value }} —
                    {{ form.controls.bairro.value }}, {{ form.controls.cidade.value }} -
                    {{ form.controls.uf.value }}
                  </dd>
                </div>
                <div>
                  <dt>Área</dt>
                  <dd>{{ form.controls.areaTotal.value }} m²</dd>
                </div>
                <div>
                  <dt>Cômodos</dt>
                  <dd>
                    {{ form.controls.quartos.value }} qto · {{ form.controls.banheiros.value }} banh
                    · {{ form.controls.vagas.value }} vaga(s)
                  </dd>
                </div>
                <div>
                  <dt>Fotos</dt>
                  <dd>{{ imagensAtuais().length + novasFotos().length }}</dd>
                </div>
              </dl>
              @if (imagensAtuais().length + novasFotos().length === 0) {
                <p class="alerta-info">
                  Sem fotos, o imóvel fica salvo como rascunho. Adicione fotos para enviar para
                  aprovação.
                </p>
              }
            }
          }

          <footer class="rodape">
            <button appButton type="button" variante="fantasma" (click)="voltar()">
              {{ passo() === 0 ? 'Cancelar' : 'Voltar' }}
            </button>
            <div class="row">
              @if (passo() === passos.length - 1) {
                <button
                  appButton
                  type="button"
                  variante="contorno"
                  [carregando]="salvando() === 'rascunho'"
                  [desabilitado]="!!salvando()"
                  (click)="salvar(false)"
                >
                  Salvar rascunho
                </button>
                <button
                  appButton
                  type="button"
                  [carregando]="salvando() === 'enviar'"
                  [desabilitado]="
                    !!salvando() || imagensAtuais().length + novasFotos().length === 0
                  "
                  (click)="salvar(true)"
                >
                  Salvar e enviar para aprovação
                </button>
              } @else {
                <button appButton type="submit">Continuar</button>
              }
            </div>
          </footer>
        </form>
      }
    </div>
  `,
  styles: `
    .passos {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .passos button {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      width: 100%;
      padding: 0;
      border: none;
      background: none;
      font: inherit;
      cursor: pointer;
    }
    .passos button:disabled {
      cursor: not-allowed;
    }
    .bolinha {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 2px solid var(--color-border);
      background: var(--color-bg);
      font-weight: 700;
      color: var(--color-muted);
    }
    .feito .bolinha {
      background: var(--color-success);
      border-color: var(--color-success);
      color: var(--color-on-dark);
    }
    .atual .bolinha {
      background: var(--color-primary);
      border-color: var(--color-primary);
      color: var(--color-on-dark);
    }
    .rotulo {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--color-muted);
    }
    .atual .rotulo {
      color: var(--color-primary);
    }
    @media (max-width: 575px) {
      .rotulo {
        display: none;
      }
    }
    .finalidades {
      display: flex;
      gap: var(--space-5);
      margin: 0;
      padding: 0;
      border: none;
    }
    .obrigatorio {
      color: var(--color-danger);
    }
    .texto-erro {
      margin: 0;
      color: var(--color-danger);
      font-size: var(--font-size-xs);
      font-weight: 500;
    }
    .lista-checks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      border: none;
    }
    .atuais {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .atuais li {
      position: relative;
      border-radius: var(--radius-field);
      overflow: hidden;
      border: 2px solid transparent;
    }
    .atuais li.capa {
      border-color: var(--color-primary);
    }
    .atuais img {
      display: block;
      width: 100%;
      height: 100px;
      object-fit: cover;
    }
    .atuais__acoes {
      position: absolute;
      inset: auto 6px 6px 6px;
      display: flex;
      justify-content: space-between;
    }
    .atuais__acoes button {
      display: inline-flex;
      padding: 6px;
      border: none;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.92);
      cursor: pointer;
    }
    .selo-capa {
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      background: var(--color-primary);
      color: var(--color-on-dark);
      font-size: var(--font-size-xs);
      font-weight: 700;
    }
    .rodape {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      flex-wrap: wrap;
      padding-top: var(--space-4);
      border-top: 1px solid var(--color-border);
    }
  `,
})
export class ImovelFormPage {
  readonly id = input<string>();

  private readonly catalogo = inject(CatalogoService);
  private readonly imoveis = inject(ImovelService);
  private readonly mensagens = inject(MensagemService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly i = { Check, Star, Trash2 };
  protected readonly passos = PASSOS;
  protected readonly passo = signal(0);
  protected readonly editando = computed(() => !!this.id());
  protected readonly salvando = signal<'' | 'rascunho' | 'enviar'>('');

  protected readonly tipos = carga(() => this.catalogo.tipos());
  protected readonly caracteristicas = carga(() => this.catalogo.caracteristicas());
  protected readonly corretores = carga(() => this.mensagens.corretores());

  protected readonly form = this.fb.group({
    tipoId: num(null, Validators.required),
    corretorId: num(null, Validators.required),
    titulo: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(120)]],
    descricao: ['', Validators.maxLength(4000)],
    venda: [true],
    aluguel: [false],
    precoVenda: num(null, Validators.min(1)),
    valorAluguel: num(null, Validators.min(1)),
    condominio: num(null, Validators.min(0)),
    iptu: num(null, Validators.min(0)),
    cep: ['', [Validators.required, cepValidator]],
    cidade: ['', [Validators.required, Validators.maxLength(120)]],
    uf: ['', Validators.required],
    bairro: ['', [Validators.required, Validators.maxLength(120)]],
    logradouro: ['', Validators.required],
    numero: [''],
    complemento: [''],
    areaTotal: num(null, Validators.required, Validators.min(1)),
    areaConstruida: num(null, Validators.min(0)),
    quartos: num(0, Validators.required, Validators.min(0)),
    suites: num(0, Validators.min(0)),
    banheiros: num(1, Validators.required, Validators.min(0)),
    vagas: num(0, Validators.required, Validators.min(0)),
  });
  protected readonly ufs = UFS;
  protected readonly venda = toSignal(this.form.controls.venda.valueChanges, {
    initialValue: true,
  });
  protected readonly aluguel = toSignal(this.form.controls.aluguel.valueChanges, {
    initialValue: false,
  });
  private readonly tipoId = toSignal(this.form.controls.tipoId.valueChanges, {
    initialValue: null,
  });
  /** Id do imóvel criado nesta tela: se as fotos falharem, salvar de novo edita em vez de criar outro. */
  private idCriado: number | null = null;
  protected readonly semFinalidade = signal(false);
  protected readonly selecionadas = signal<number[]>([]);
  protected readonly original = carga<ImovelDetalhe | undefined, string | undefined>(
    (id) => (id ? this.imoveis.detalhe(Number(id)) : of(undefined)),
    () => this.id(),
  );
  protected readonly imagensAtuais = signal<ImagemImovel[]>([]);
  protected readonly novasFotos = signal<ArquivoSelecionado[]>([]);

  private readonly corretorId = toSignal(this.form.controls.corretorId.valueChanges, {
    initialValue: null,
  });
  protected readonly nomeCorretor = computed(
    () => this.corretores.valor()?.find((c) => c.id === this.corretorId())?.nome ?? '—',
  );
  protected readonly nomeTipo = computed(
    () => this.tipos.valor()?.find((t) => t.id === this.tipoId())?.nome ?? '—',
  );

  constructor() {
    effect(() => {
      const im = this.original.valor();
      if (im) {
        untracked(() => this.preencher(im));
      }
    });
    effect(() => {
      const venda = this.venda();
      const aluguel = this.aluguel();
      untracked(() => {
        this.form.controls.precoVenda.setValidators(
          venda ? [Validators.required, Validators.min(1)] : [],
        );
        this.form.controls.valorAluguel.setValidators(
          aluguel ? [Validators.required, Validators.min(1)] : [],
        );
        this.form.controls.precoVenda.updateValueAndValidity({ emitEvent: false });
        this.form.controls.valorAluguel.updateValueAndValidity({ emitEvent: false });
        if (venda || aluguel) {
          this.semFinalidade.set(false);
        }
      });
    });
  }

  private preencher(im: ImovelDetalhe): void {
    this.form.patchValue({
      tipoId: im.tipo.id,
      corretorId: im.corretorId ?? null,
      titulo: im.titulo,
      descricao: im.descricao ?? '',
      venda: im.venda,
      aluguel: im.aluguel,
      precoVenda: im.precoVenda ?? null,
      valorAluguel: im.valorAluguel ?? null,
      condominio: im.condominio ?? null,
      iptu: im.iptu ?? null,
      cep: im.localizacao.cep,
      cidade: im.localizacao.cidade,
      uf: im.localizacao.uf,
      bairro: im.localizacao.bairro,
      logradouro: im.localizacao.logradouro ?? '',
      numero: im.localizacao.numero ?? '',
      complemento: im.localizacao.complemento ?? '',
      areaTotal: im.areaTotal ?? null,
      areaConstruida: im.areaConstruida ?? null,
      quartos: im.quartos,
      suites: im.suites,
      banheiros: im.banheiros,
      vagas: im.vagas,
    });
    this.selecionadas.set(im.caracteristicas.map((c) => c.id));
    this.imagensAtuais.set(im.imagens);
  }

  private camposDoPasso(p: number): string[] {
    return [
      [
        'tipoId',
        'corretorId',
        'titulo',
        'descricao',
        'precoVenda',
        'valorAluguel',
        'condominio',
        'iptu',
      ],
      ['cep', 'cidade', 'uf', 'bairro', 'logradouro'],
      ['areaTotal', 'areaConstruida', 'quartos', 'suites', 'banheiros', 'vagas'],
      [],
      [],
    ][p];
  }

  protected passoValido(p: number): boolean {
    const v = this.form.getRawValue();
    if (p === 0 && !v.venda && !v.aluguel) {
      return false;
    }
    return this.camposDoPasso(p).every((c) => this.form.get(c)?.valid);
  }

  protected irPara(p: number): void {
    if (p <= this.passo() || this.passoValido(this.passo())) {
      this.passo.set(p);
    }
  }

  protected avancar(): void {
    const p = this.passo();
    if (!this.passoValido(p)) {
      this.camposDoPasso(p).forEach((c) => this.form.get(c)?.markAsTouched());
      const v = this.form.getRawValue();
      this.semFinalidade.set(p === 0 && !v.venda && !v.aluguel);
      return;
    }
    this.passo.set(Math.min(p + 1, PASSOS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected voltar(): void {
    if (this.passo() === 0) {
      void this.router.navigateByUrl('/proprietario/imoveis');
    } else {
      this.passo.update((p) => p - 1);
    }
  }

  protected alternarCaracteristica(id: number): void {
    this.selecionadas.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  protected definirCapa(img: ImagemImovel): void {
    const id = this.original.valor()?.id;
    if (!id) {
      return;
    }
    this.imoveis.definirCapa(id, img.id).subscribe({
      next: (lista) => this.imagensAtuais.set(lista),
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }

  protected async removerImagem(img: ImagemImovel): Promise<void> {
    const id = this.original.valor()?.id;
    if (!id) {
      return;
    }
    const r = await this.confirmacao.abrir({
      titulo: 'Remover foto',
      mensagem: 'A foto será removida do anúncio.',
      textoConfirmar: 'Remover',
      perigo: true,
    });
    if (!r.confirmado) {
      return;
    }
    this.imoveis.removerImagem(id, img.id).subscribe({
      next: () => this.imagensAtuais.update((l) => l.filter((x) => x.id !== img.id)),
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }

  /** Cidade e bairro digitados: o backend reaproveita os que já existem (sem acento e sem caixa). */
  private bairroDigitado(): Observable<number> {
    const v = this.form.getRawValue();
    return this.catalogo.criarCidade(v.cidade.trim(), v.uf).pipe(
      switchMap((c) => this.catalogo.criarBairro(c.id, v.bairro.trim())),
      map((b) => b.id),
    );
  }

  private requisicao(bairroId: number): ImovelRequest {
    const v = this.form.getRawValue();
    const opcional = (n: number | null) => (n === null ? undefined : Number(n));
    return {
      tipoId: Number(v.tipoId),
      titulo: v.titulo.trim(),
      descricao: v.descricao.trim() || undefined,
      venda: v.venda,
      aluguel: v.aluguel,
      precoVenda: v.venda ? opcional(v.precoVenda) : undefined,
      valorAluguel: v.aluguel ? opcional(v.valorAluguel) : undefined,
      condominio: opcional(v.condominio),
      iptu: opcional(v.iptu),
      cep: somenteDigitos(v.cep),
      bairroId,
      logradouro: v.logradouro.trim(),
      numero: v.numero.trim() || undefined,
      complemento: v.complemento.trim() || undefined,
      areaTotal: opcional(v.areaTotal),
      areaConstruida: opcional(v.areaConstruida),
      quartos: Number(v.quartos ?? 0),
      suites: Number(v.suites ?? 0),
      banheiros: Number(v.banheiros ?? 0),
      vagas: Number(v.vagas ?? 0),
      caracteristicas: this.selecionadas(),
      corretorId: v.corretorId === null ? undefined : Number(v.corretorId),
    };
  }

  protected salvar(enviar: boolean): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const invalido = [0, 1, 2].find((p) => !this.passoValido(p)) ?? 0;
      this.passo.set(invalido);
      this.toast.alerta('Revise os campos destacados.');
      return;
    }
    const original = this.original.valor();
    const fotos = this.novasFotos();
    this.salvando.set(enviar ? 'enviar' : 'rascunho');

    const idExistente = original?.id ?? this.idCriado;
    const salvarDados: Observable<ImovelDetalhe> = this.bairroDigitado().pipe(
      switchMap((bairroId) =>
        idExistente
          ? this.imoveis.editar(idExistente, this.requisicao(bairroId))
          : this.imoveis
              .criar(this.requisicao(bairroId))
              .pipe(tap((im) => (this.idCriado = im.id))),
      ),
    );
    salvarDados
      .pipe(
        switchMap((im) => {
          if (!fotos.length) {
            return of(im);
          }
          return from(fotos).pipe(
            concatMap((f) =>
              this.imoveis
                .enviarImagem(im.id, f.arquivo)
                .pipe(map((img) => ({ img, capa: f.capa }))),
            ),
            toArray(),
            switchMap((enviadas) => {
              const capa = enviadas.find((e) => e.capa);
              return capa
                ? this.imoveis.definirCapa(im.id, capa.img.id).pipe(map(() => im))
                : of(im);
            }),
          );
        }),
        switchMap((im) =>
          enviar && ['RASCUNHO', 'REJEITADO', 'RETIRADO'].includes(im.statusAprovacao)
            ? this.imoveis.submeter(im.id)
            : of(im),
        ),
        tap(() => this.salvando.set('')),
      )
      .subscribe({
        next: (im) => {
          this.toast.sucesso(
            enviar
              ? 'Imóvel enviado para aprovação. Você será avisado quando for revisado.'
              : im.statusAprovacao === 'PENDENTE'
                ? 'Alterações salvas; o anúncio voltou para análise.'
                : 'Imóvel salvo.',
          );
          void this.router.navigateByUrl('/proprietario/imoveis');
        },
        error: (e: unknown) => {
          this.salvando.set('');
          this.toast.erro(mensagemDeErro(e));
        },
      });
  }
}
