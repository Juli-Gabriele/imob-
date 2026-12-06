import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ArrowUpDown,
  Check,
  ChefHat,
  Dumbbell,
  Fence,
  Flower2,
  Gamepad2,
  LucideAngularModule,
  LucideIconData,
  PartyPopper,
  PawPrint,
  ShieldCheck,
  Snowflake,
  Sofa,
  Sun,
  UtensilsCrossed,
  WashingMachine,
  Waves,
} from 'lucide-angular';
import { catchError, map, of } from 'rxjs';

import { codigoDeErro, mensagemDeErro } from '../../core/http/erros';
import { CatalogoService } from '../../core/services/catalogo.service';
import { ClienteService } from '../../core/services/cliente.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  AceitaCondominio,
  FinalidadeDesejada,
  Preferencias,
  PreferenciasRequest,
} from '../../shared/models';
import { carga } from '../../shared/utils/carga';

const num = () => new FormControl<number | null>(null);

/** Ícone de cada característica; as que não estiverem aqui usam o check. */
const ICONES: Record<string, LucideIconData> = {
  academia: Dumbbell,
  'aceita pets': PawPrint,
  'ar-condicionado': Snowflake,
  churrasqueira: UtensilsCrossed,
  elevador: ArrowUpDown,
  jardim: Flower2,
  mobiliado: Sofa,
  piscina: Waves,
  playground: Gamepad2,
  'portaria 24h': ShieldCheck,
  quintal: Fence,
  'salão de festas': PartyPopper,
  varanda: Sun,
  'varanda gourmet': ChefHat,
  'área de serviço': WashingMachine,
};

@Component({
  selector: 'app-preferencias-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    LucideAngularModule,
    ButtonComponent,
    FormFieldComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header titulo="Preferências" />

      @if (atual.carregando()) {
        <app-skeleton variante="bloco" [altura]="400" />
      } @else {
        <form class="stack" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
          <section class="card stack">
            <h2 class="secao-titulo">Quanto?</h2>
            <div class="grid grid--4">
              <app-form-field label="Compra: mínimo (R$)" fieldId="pr-cmin"
                ><input
                  id="pr-cmin"
                  class="input"
                  type="number"
                  min="0"
                  step="10000"
                  formControlName="precoCompraMin"
              /></app-form-field>
              <app-form-field label="Compra: máximo (R$)" fieldId="pr-cmax"
                ><input
                  id="pr-cmax"
                  class="input"
                  type="number"
                  min="0"
                  step="10000"
                  formControlName="precoCompraMax"
              /></app-form-field>
              <app-form-field label="Aluguel: mínimo (R$)" fieldId="pr-amin"
                ><input
                  id="pr-amin"
                  class="input"
                  type="number"
                  min="0"
                  step="100"
                  formControlName="precoAluguelMin"
              /></app-form-field>
              <app-form-field label="Aluguel: máximo (R$)" fieldId="pr-amax"
                ><input
                  id="pr-amax"
                  class="input"
                  type="number"
                  min="0"
                  step="100"
                  formControlName="precoAluguelMax"
              /></app-form-field>
            </div>
            <label class="checkbox"
              ><input type="checkbox" formControlName="precoMaxRigido" /> Não mostrar imóveis acima
              do preço máximo</label
            >
            <div class="grid grid--3">
              <app-form-field label="Condomínio" fieldId="pr-cond">
                <select id="pr-cond" class="native-select" formControlName="aceitaCondominio">
                  <option value="INDIFERENTE">Indiferente</option>
                  <option value="SIM">Aceito condomínio</option>
                  <option value="NAO">Prefiro sem condomínio</option>
                </select>
              </app-form-field>
              <app-form-field label="Condomínio até (R$)" fieldId="pr-condmax"
                ><input
                  id="pr-condmax"
                  class="input"
                  type="number"
                  min="0"
                  step="50"
                  formControlName="condominioMax"
              /></app-form-field>
            </div>
          </section>

          <section class="card stack">
            <h2 class="secao-titulo">Como?</h2>
            <div class="grid grid--4">
              <app-form-field label="Quartos (mín./máx.)" fieldId="pr-qmin">
                <div class="par">
                  <input
                    id="pr-qmin"
                    class="input"
                    type="number"
                    min="0"
                    max="20"
                    formControlName="quartosMin"
                    aria-label="Quartos mínimo"
                  />
                  <span aria-hidden="true">/</span>
                  <input
                    class="input"
                    type="number"
                    min="0"
                    max="20"
                    formControlName="quartosMax"
                    aria-label="Quartos máximo"
                  />
                </div>
              </app-form-field>
              <app-form-field label="Banheiros (mín.)" fieldId="pr-bmin"
                ><input
                  id="pr-bmin"
                  class="input"
                  type="number"
                  min="0"
                  max="20"
                  formControlName="banheirosMin"
              /></app-form-field>
              <app-form-field label="Vagas (mín.)" fieldId="pr-vmin"
                ><input
                  id="pr-vmin"
                  class="input"
                  type="number"
                  min="0"
                  max="20"
                  formControlName="vagasMin"
              /></app-form-field>
              <app-form-field label="Área (mín./máx. m²)" fieldId="pr-amin2">
                <div class="par">
                  <input
                    id="pr-amin2"
                    class="input"
                    type="number"
                    min="0"
                    formControlName="areaMin"
                    aria-label="Área mínima"
                  />
                  <span aria-hidden="true">/</span>
                  <input
                    class="input"
                    type="number"
                    min="0"
                    formControlName="areaMax"
                    aria-label="Área máxima"
                  />
                </div>
              </app-form-field>
            </div>
            <fieldset class="chips">
              <legend>Características desejadas</legend>
              @for (c of caracteristicas.valor(); track c.id) {
                <label class="chip" [class.marcada]="marcado('caracteristicas', c.id)">
                  <input
                    type="checkbox"
                    class="sr-only"
                    [checked]="marcado('caracteristicas', c.id)"
                    (change)="alternar('caracteristicas', c.id)"
                  />
                  <lucide-icon [img]="icone(c.nome)" [size]="14" aria-hidden="true" />
                  {{ c.nome }}
                </label>
              }
            </fieldset>
          </section>

          <div class="row">
            <button appButton type="submit" tamanho="lg" [carregando]="salvando()">
              Salvar e ver compatíveis
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: `
    .par {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .par .input {
      min-width: 0;
    }
    .chips {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      justify-items: start;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      border: none;
    }
    .chips legend {
      margin-bottom: var(--space-2);
      font-size: var(--font-size-sm);
      font-weight: 600;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      padding: 2px var(--space-3);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-pill);
      font-size: var(--font-size-sm);
      cursor: pointer;
      white-space: nowrap;
    }
    .chip.marcada {
      border-color: var(--color-primary);
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    .chip:has(input:focus-visible) {
      box-shadow: var(--focus-ring);
    }
  `,
})
export class PreferenciasPage {
  private readonly cliente = inject(ClienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly caracteristicas = carga(() => this.catalogo.caracteristicas());

  protected readonly form = this.fb.group({
    finalidade: this.fb.control<FinalidadeDesejada>('AMBAS'),
    precoCompraMin: num(),
    precoCompraMax: num(),
    precoAluguelMin: num(),
    precoAluguelMax: num(),
    precoMaxRigido: [false],
    quartosMin: num(),
    quartosMax: num(),
    banheirosMin: num(),
    vagasMin: num(),
    areaMin: num(),
    areaMax: num(),
    aceitaCondominio: this.fb.control<AceitaCondominio>('INDIFERENTE'),
    condominioMax: num(),
  });
  private readonly selecao = signal<
    Record<'tipos' | 'cidades' | 'bairros' | 'caracteristicas', number[]>
  >({ tipos: [], cidades: [], bairros: [], caracteristicas: [] });
  protected readonly salvando = signal(false);

  protected readonly atual = carga(() =>
    this.cliente.preferencias().pipe(
      map((p) => {
        this.preencher(p);
        return p;
      }),
      catchError((e: unknown) => {
        if (codigoDeErro(e) === 'PREFERENCIAS_NAO_CADASTRADAS') {
          return of(null);
        }
        throw e;
      }),
    ),
  );

  private preencher(p: Preferencias): void {
    this.form.patchValue({
      finalidade: p.finalidade,
      precoCompraMin: p.precoCompraMin ?? null,
      precoCompraMax: p.precoCompraMax ?? null,
      precoAluguelMin: p.precoAluguelMin ?? null,
      precoAluguelMax: p.precoAluguelMax ?? null,
      precoMaxRigido: p.precoMaxRigido,
      quartosMin: p.quartosMin ?? null,
      quartosMax: p.quartosMax ?? null,
      banheirosMin: p.banheirosMin ?? null,
      vagasMin: p.vagasMin ?? null,
      areaMin: p.areaMin ?? null,
      areaMax: p.areaMax ?? null,
      aceitaCondominio: p.aceitaCondominio ?? 'INDIFERENTE',
      condominioMax: p.condominioMax ?? null,
    });
    this.selecao.set({
      tipos: p.tipos.map((x) => x.id),
      cidades: p.cidades.map((x) => x.id),
      bairros: p.bairros.map((x) => x.id),
      caracteristicas: p.caracteristicas.map((x) => x.id),
    });
  }

  protected icone(nome: string): LucideIconData {
    return ICONES[nome.trim().toLowerCase()] ?? Check;
  }

  protected marcado(
    grupo: 'tipos' | 'cidades' | 'bairros' | 'caracteristicas',
    id: number,
  ): boolean {
    return this.selecao()[grupo].includes(id);
  }

  protected alternar(grupo: 'tipos' | 'cidades' | 'bairros' | 'caracteristicas', id: number): void {
    this.selecao.update((s) => {
      const lista = s[grupo].includes(id) ? s[grupo].filter((x) => x !== id) : [...s[grupo], id];
      return { ...s, [grupo]: lista };
    });
  }

  protected salvar(): void {
    const v = this.form.getRawValue();
    const s = this.selecao();
    const opcional = (n: number | null) =>
      n === null || Number.isNaN(Number(n)) ? undefined : Number(n);
    const req: PreferenciasRequest = {
      finalidade: v.finalidade,
      tipos: s.tipos,
      cidades: s.cidades,
      bairros: s.bairros,
      caracteristicas: s.caracteristicas,
      precoCompraMin: opcional(v.precoCompraMin),
      precoCompraMax: opcional(v.precoCompraMax),
      precoAluguelMin: opcional(v.precoAluguelMin),
      precoAluguelMax: opcional(v.precoAluguelMax),
      precoMaxRigido: v.precoMaxRigido,
      quartosMin: opcional(v.quartosMin),
      quartosMax: opcional(v.quartosMax),
      banheirosMin: opcional(v.banheirosMin),
      vagasMin: opcional(v.vagasMin),
      areaMin: opcional(v.areaMin),
      areaMax: opcional(v.areaMax),
      aceitaCondominio: v.aceitaCondominio,
      condominioMax: opcional(v.condominioMax),
    };
    this.salvando.set(true);
    this.cliente.salvarPreferencias(req).subscribe({
      next: () => {
        this.salvando.set(false);
        this.toast.sucesso('Preferências salvas. Veja os imóveis que combinam com você.');
        void this.router.navigateByUrl('/cliente/compativeis');
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }
}
