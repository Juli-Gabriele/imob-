import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { Bairro, Cidade, Finalidade, FiltroImoveis, ItemCatalogo, Opcao } from '../../models';
import { ButtonComponent } from '../button/button.component';
import { SelectComponent } from '../select/select.component';

/**
 * Filtros da listagem de imóveis. Componente de apresentação: recebe os valores
 * atuais (vindos da URL) e o catálogo, e emite os filtros aplicados.
 * Quando a cidade muda, emite `cidadeMudou` para quem usa carregar os bairros.
 */
@Component({
  selector: 'app-property-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SelectComponent, ButtonComponent],
  templateUrl: './property-filters.component.html',
  styleUrl: './property-filters.component.css',
})
export class PropertyFiltersComponent {
  readonly valores = input<FiltroImoveis>({});
  readonly cidades = input<Cidade[]>([]);
  readonly bairros = input<Bairro[]>([]);
  readonly tipos = input<ItemCatalogo[]>([]);
  readonly caracteristicas = input<ItemCatalogo[]>([]);
  /** Esconde o campo de finalidade (páginas /comprar e /alugar). */
  readonly finalidadeFixa = input(false);
  readonly aplicar = output<FiltroImoveis>();
  readonly cidadeMudou = output<number | null>();

  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    finalidade: this.fb.control<Finalidade | null>(null),
    cidadeId: this.fb.control<number | null>(null),
    bairroId: this.fb.control<number | null>(null),
    tipoId: this.fb.control<number | null>(null),
    precoMin: this.fb.control<number | null>(null),
    precoMax: this.fb.control<number | null>(null),
    quartosMin: this.fb.control<number | null>(null),
    banheirosMin: this.fb.control<number | null>(null),
    vagasMin: this.fb.control<number | null>(null),
    areaMin: this.fb.control<number | null>(null),
    areaMax: this.fb.control<number | null>(null),
    caracteristicas: this.fb.control<number[]>([]),
  });

  protected readonly opcoesFinalidade: Opcao<Finalidade>[] = [
    { value: 'VENDA', label: 'Comprar' },
    { value: 'ALUGUEL', label: 'Alugar' },
  ];
  protected readonly opcoesMinimo: Opcao<number>[] = [1, 2, 3, 4].map((n) => ({ value: n, label: `${n}+` }));
  protected readonly opcoesCidades = computed<Opcao<number>[]>(() =>
    this.cidades().map((c) => ({ value: c.id, label: `${c.nome} - ${c.uf}` })),
  );
  protected readonly opcoesBairros = computed<Opcao<number>[]>(() =>
    this.bairros().map((b) => ({ value: b.id, label: b.nome })),
  );
  protected readonly opcoesTipos = computed<Opcao<number>[]>(() =>
    this.tipos().map((t) => ({ value: t.id, label: t.nome })),
  );

  constructor() {
    effect(() => {
      const v = this.valores();
      this.form.reset(
        {
          finalidade: v.finalidade ?? null,
          cidadeId: v.cidadeId ?? null,
          bairroId: v.bairroId ?? null,
          tipoId: v.tipoId ?? null,
          precoMin: v.precoMin ?? null,
          precoMax: v.precoMax ?? null,
          quartosMin: v.quartosMin ?? null,
          banheirosMin: v.banheirosMin ?? null,
          vagasMin: v.vagasMin ?? null,
          areaMin: v.areaMin ?? null,
          areaMax: v.areaMax ?? null,
          caracteristicas: v.caracteristicas ?? [],
        },
        { emitEvent: false },
      );
    });
    this.form.controls.cidadeId.valueChanges.pipe(takeUntilDestroyed()).subscribe((cidade) => {
      this.form.controls.bairroId.setValue(null, { emitEvent: false });
      this.cidadeMudou.emit(cidade);
    });
  }

  protected marcada(id: number): boolean {
    return this.form.controls.caracteristicas.value.includes(id);
  }

  protected alternarCaracteristica(id: number, marcada: boolean): void {
    const atuais = this.form.controls.caracteristicas.value;
    this.form.controls.caracteristicas.setValue(marcada ? [...atuais, id] : atuais.filter((c) => c !== id));
  }

  protected enviar(): void {
    const v = this.form.getRawValue();
    const filtro: FiltroImoveis = {};
    for (const [chave, valor] of Object.entries(v)) {
      if (valor !== null && !(Array.isArray(valor) && !valor.length)) {
        (filtro as Record<string, unknown>)[chave] = valor;
      }
    }
    if (this.finalidadeFixa()) {
      filtro.finalidade = this.valores().finalidade;
    }
    this.aplicar.emit(filtro);
  }

  protected limpar(): void {
    this.form.reset();
    this.aplicar.emit(this.finalidadeFixa() ? { finalidade: this.valores().finalidade } : {});
  }
}
