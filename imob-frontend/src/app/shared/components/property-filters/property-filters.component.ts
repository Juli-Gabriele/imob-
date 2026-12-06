import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { Finalidade, FiltroImoveis, ItemCatalogo, Opcao } from '../../models';
import { ButtonComponent } from '../button/button.component';
import { SelectComponent } from '../select/select.component';

@Component({
  selector: 'app-property-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SelectComponent, ButtonComponent],
  templateUrl: './property-filters.component.html',
  styleUrl: './property-filters.component.css',
})
export class PropertyFiltersComponent {
  readonly valores = input<FiltroImoveis>({});
  readonly tipos = input<ItemCatalogo[]>([]);
  readonly caracteristicas = input<ItemCatalogo[]>([]);
  /** Esconde o campo de finalidade (páginas /comprar e /alugar). */
  readonly finalidadeFixa = input(false);
  readonly aplicar = output<FiltroImoveis>();

  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    finalidade: this.fb.control<Finalidade | null>(null),
    cidade: this.fb.control(''),
    bairro: this.fb.control(''),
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
  protected readonly opcoesMinimo: Opcao<number>[] = [1, 2, 3, 4].map((n) => ({
    value: n,
    label: `${n}+`,
  }));
  protected readonly opcoesTipos = computed<Opcao<number>[]>(() =>
    this.tipos().map((t) => ({ value: t.id, label: t.nome })),
  );

  constructor() {
    effect(() => {
      const v = this.valores();
      this.form.reset(
        {
          finalidade: v.finalidade ?? null,
          cidade: v.cidade ?? '',
          bairro: v.bairro ?? '',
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
  }

  protected marcada(id: number): boolean {
    return this.form.controls.caracteristicas.value.includes(id);
  }

  protected alternarCaracteristica(id: number, marcada: boolean): void {
    const atuais = this.form.controls.caracteristicas.value;
    this.form.controls.caracteristicas.setValue(
      marcada ? [...atuais, id] : atuais.filter((c) => c !== id),
    );
  }

  protected enviar(): void {
    const v = this.form.getRawValue();
    const filtro: FiltroImoveis = {};
    for (const [chave, valor] of Object.entries(v)) {
      const texto = typeof valor === 'string' ? valor.trim() : valor;
      if (texto !== null && texto !== '' && !(Array.isArray(texto) && !texto.length)) {
        (filtro as Record<string, unknown>)[chave] = texto;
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
