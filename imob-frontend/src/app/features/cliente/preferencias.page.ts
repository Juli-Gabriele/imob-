import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';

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
  Bairro,
  FinalidadeDesejada,
  Preferencias,
  PreferenciasRequest,
} from '../../shared/models';
import { carga } from '../../shared/utils/carga';

const num = () => new FormControl<number | null>(null);

@Component({
  selector: 'app-preferencias-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormFieldComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Minhas preferências"
        subtitulo="Quanto mais detalhes, mais precisa fica a nota de compatibilidade."
      />

      @if (atual.carregando()) {
        <app-skeleton variante="bloco" [altura]="400" />
      } @else {
        <form class="stack" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
          <section class="card stack">
            <h2 class="secao-titulo">O que você procura?</h2>
            <div class="opcoes" role="radiogroup" aria-label="Finalidade">
              @for (f of finalidades; track f.valor) {
                <label class="opcao" [class.marcada]="finalidade() === f.valor">
                  <input
                    type="radio"
                    formControlName="finalidade"
                    [value]="f.valor"
                    class="sr-only"
                  />
                  {{ f.label }}
                </label>
              }
            </div>
            <fieldset class="lista-checks">
              <legend>Tipos de imóvel</legend>
              @for (t of tipos.valor(); track t.id) {
                <label class="checkbox"
                  ><input
                    type="checkbox"
                    [checked]="marcado('tipos', t.id)"
                    (change)="alternar('tipos', t.id)"
                  />
                  {{ t.nome }}</label
                >
              }
            </fieldset>
          </section>

          <section class="card stack">
            <h2 class="secao-titulo">Onde?</h2>
            <fieldset class="lista-checks">
              <legend>Cidades</legend>
              @for (c of cidades.valor(); track c.id) {
                <label class="checkbox"
                  ><input
                    type="checkbox"
                    [checked]="marcado('cidades', c.id)"
                    (change)="alternar('cidades', c.id)"
                  />
                  {{ c.nome }} - {{ c.uf }}</label
                >
              }
            </fieldset>
            @if (bairros.valor()?.length) {
              <fieldset class="lista-checks">
                <legend>Bairros preferidos (opcional)</legend>
                @for (b of bairros.valor(); track b.id) {
                  <label class="checkbox"
                    ><input
                      type="checkbox"
                      [checked]="marcado('bairros', b.id)"
                      (change)="alternar('bairros', b.id)"
                    />
                    {{ b.nome }}</label
                  >
                }
              </fieldset>
            }
          </section>

          <section class="card stack">
            <h2 class="secao-titulo">Quanto?</h2>
            <div class="grid grid--4">
              @if (finalidade() !== 'ALUGUEL') {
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
              }
              @if (finalidade() !== 'COMPRA') {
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
              }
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
              <app-form-field label="Quartos (mín.)" fieldId="pr-qmin"
                ><input
                  id="pr-qmin"
                  class="input"
                  type="number"
                  min="0"
                  max="20"
                  formControlName="quartosMin"
              /></app-form-field>
              <app-form-field label="Quartos (máx.)" fieldId="pr-qmax"
                ><input
                  id="pr-qmax"
                  class="input"
                  type="number"
                  min="0"
                  max="20"
                  formControlName="quartosMax"
              /></app-form-field>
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
              <app-form-field label="Área mínima (m²)" fieldId="pr-amin2"
                ><input id="pr-amin2" class="input" type="number" min="0" formControlName="areaMin"
              /></app-form-field>
              <app-form-field label="Área máxima (m²)" fieldId="pr-amax2"
                ><input id="pr-amax2" class="input" type="number" min="0" formControlName="areaMax"
              /></app-form-field>
            </div>
            <fieldset class="lista-checks">
              <legend>Características desejadas</legend>
              @for (c of caracteristicas.valor(); track c.id) {
                <label class="checkbox"
                  ><input
                    type="checkbox"
                    [checked]="marcado('caracteristicas', c.id)"
                    (change)="alternar('caracteristicas', c.id)"
                  />
                  {{ c.nome }}</label
                >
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
    .opcoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
    .opcao {
      padding: var(--space-2) var(--space-4);
      border: 2px solid var(--color-border);
      border-radius: var(--radius-pill);
      font-weight: 600;
      cursor: pointer;
    }
    .opcao.marcada {
      border-color: var(--color-primary);
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    .opcao:has(input:focus-visible) {
      box-shadow: var(--focus-ring);
    }
    .lista-checks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      border: none;
    }
  `,
})
export class PreferenciasPage {
  private readonly cliente = inject(ClienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly finalidades: { valor: FinalidadeDesejada; label: string }[] = [
    { valor: 'COMPRA', label: 'Comprar' },
    { valor: 'ALUGUEL', label: 'Alugar' },
    { valor: 'AMBAS', label: 'Tanto faz' },
  ];
  protected readonly tipos = carga(() => this.catalogo.tipos());
  protected readonly caracteristicas = carga(() => this.catalogo.caracteristicas());
  protected readonly cidades = carga(() => this.catalogo.cidades().pipe(map((p) => p.content)));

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
  protected readonly finalidade = toSignal(this.form.controls.finalidade.valueChanges, {
    initialValue: 'AMBAS' as FinalidadeDesejada,
  });
  private readonly selecao = signal<
    Record<'tipos' | 'cidades' | 'bairros' | 'caracteristicas', number[]>
  >({ tipos: [], cidades: [], bairros: [], caracteristicas: [] });
  protected readonly bairros = carga(
    (ids: number[]) =>
      ids.length
        ? forkJoin(ids.map((id) => this.catalogo.bairros(id))).pipe(
            map((l) => l.flat() as Bairro[]),
          )
        : of([] as Bairro[]),
    () => this.selecao().cidades,
  );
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
    const bairrosValidos = s.bairros.filter((id) =>
      (this.bairros.valor() ?? []).some((b) => b.id === id),
    );
    const req: PreferenciasRequest = {
      finalidade: v.finalidade,
      tipos: s.tipos,
      cidades: s.cidades,
      bairros: bairrosValidos,
      caracteristicas: s.caracteristicas,
      precoCompraMin: v.finalidade === 'ALUGUEL' ? undefined : opcional(v.precoCompraMin),
      precoCompraMax: v.finalidade === 'ALUGUEL' ? undefined : opcional(v.precoCompraMax),
      precoAluguelMin: v.finalidade === 'COMPRA' ? undefined : opcional(v.precoAluguelMin),
      precoAluguelMax: v.finalidade === 'COMPRA' ? undefined : opcional(v.precoAluguelMax),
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
