import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule, Search } from 'lucide-angular';

import { Cidade, Finalidade, FiltroImoveis, ItemCatalogo, Opcao } from '../../models';
import { ButtonComponent } from '../button/button.component';
import { SelectComponent } from '../select/select.component';

@Component({
  selector: 'app-search-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, LucideAngularModule, SelectComponent, ButtonComponent],
  template: `
    <form
      class="busca"
      [formGroup]="form"
      (ngSubmit)="enviar()"
      role="search"
      aria-label="Buscar imóveis"
    >
      <div class="campo">
        <label for="busca-finalidade">Finalidade</label>
        <app-select
          inputId="busca-finalidade"
          [opcoes]="opcoesFinalidade"
          placeholder="Comprar ou alugar"
          formControlName="finalidade"
        />
      </div>
      <div class="campo">
        <label for="busca-cidade">Localização</label>
        <app-select
          inputId="busca-cidade"
          [opcoes]="opcoesCidades()"
          placeholder="Todas as cidades"
          formControlName="cidadeId"
        />
      </div>
      <div class="campo">
        <label for="busca-tipo">Tipo</label>
        <app-select
          inputId="busca-tipo"
          [opcoes]="opcoesTipos()"
          placeholder="Todos os tipos"
          formControlName="tipoId"
        />
      </div>
      <div class="campo">
        <label for="busca-preco">Preço até</label>
        <input
          id="busca-preco"
          class="input"
          type="number"
          min="0"
          step="1000"
          inputmode="numeric"
          placeholder="R$"
          formControlName="precoMax"
        />
      </div>
      <div class="campo">
        <label for="busca-quartos">Quartos</label>
        <app-select
          inputId="busca-quartos"
          [opcoes]="opcoesQuartos"
          placeholder="Qualquer"
          formControlName="quartosMin"
        />
      </div>
      <button appButton type="submit" tamanho="lg" class="enviar">
        <lucide-icon [img]="iconeBusca" [size]="18" aria-hidden="true" />
        Buscar
      </button>
    </form>
  `,
  styles: `
    .busca {
      display: grid;
      gap: var(--space-3);
      grid-template-columns: 1fr;
      padding: var(--space-4);
      border-radius: var(--radius-card);
      background: var(--color-bg);
      box-shadow: var(--shadow-lg);
    }
    @media (min-width: 576px) {
      .busca {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (min-width: 1024px) {
      .busca {
        grid-template-columns: repeat(5, 1fr) auto;
        align-items: end;
      }
    }
    .campo {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
    label {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--color-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .enviar {
      align-self: end;
    }
  `,
})
export class SearchBarComponent {
  readonly cidades = input<Cidade[]>([]);
  readonly tipos = input<ItemCatalogo[]>([]);
  readonly buscar = output<FiltroImoveis>();

  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly iconeBusca = Search;

  protected readonly form = this.fb.group({
    finalidade: this.fb.control<Finalidade | null>(null),
    cidadeId: this.fb.control<number | null>(null),
    tipoId: this.fb.control<number | null>(null),
    precoMax: this.fb.control<number | null>(null),
    quartosMin: this.fb.control<number | null>(null),
  });

  protected readonly opcoesFinalidade: Opcao<Finalidade>[] = [
    { value: 'VENDA', label: 'Comprar' },
    { value: 'ALUGUEL', label: 'Alugar' },
  ];
  protected readonly opcoesQuartos: Opcao<number>[] = [1, 2, 3, 4].map((n) => ({
    value: n,
    label: `${n}+`,
  }));
  protected readonly opcoesCidades = computed<Opcao<number>[]>(() =>
    this.cidades().map((c) => ({ value: c.id, label: `${c.nome} - ${c.uf}` })),
  );
  protected readonly opcoesTipos = computed<Opcao<number>[]>(() =>
    this.tipos().map((t) => ({ value: t.id, label: t.nome })),
  );

  protected enviar(): void {
    const v = this.form.getRawValue();
    const filtro: FiltroImoveis = {
      finalidade: v.finalidade ?? undefined,
      cidadeId: v.cidadeId ?? undefined,
      tipoId: v.tipoId ?? undefined,
      precoMax: v.precoMax ?? undefined,
      quartosMin: v.quartosMin ?? undefined,
    };
    this.buscar.emit(filtro);
  }
}
