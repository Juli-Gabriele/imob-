import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { LucideAngularModule, SlidersHorizontal, X } from 'lucide-angular';
import { map, of } from 'rxjs';

import { CatalogoService } from '../../core/services/catalogo.service';
import { FavoritarService } from '../../core/services/favoritar.service';
import { ImovelService } from '../../core/services/imovel.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { PropertyFiltersComponent } from '../../shared/components/property-filters/property-filters.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { Finalidade, FiltroImoveis, OrdenacaoImoveis } from '../../shared/models';
import { carga } from '../../shared/utils/carga';

const NUMERICOS = [
  'tipoId',
  'cidadeId',
  'bairroId',
  'precoMin',
  'precoMax',
  'quartosMin',
  'banheirosMin',
  'vagasMin',
  'areaMin',
  'areaMax',
] as const;
const ORDENACOES: { value: OrdenacaoImoveis; label: string }[] = [
  { value: 'publicadoEm,desc', label: 'Mais recentes' },
  { value: 'preco,asc', label: 'Menor preço' },
  { value: 'preco,desc', label: 'Maior preço' },
  { value: 'areaTotal,desc', label: 'Maior área' },
];

function filtroDaUrl(q: ParamMap, finalidadeFixa?: Finalidade): FiltroImoveis {
  const f: FiltroImoveis = {};
  for (const chave of NUMERICOS) {
    const v = q.get(chave);
    if (v !== null && v !== '' && !Number.isNaN(Number(v))) {
      f[chave] = Number(v);
    }
  }
  const finalidade = finalidadeFixa ?? (q.get('finalidade') as Finalidade | null);
  if (finalidade === 'VENDA' || finalidade === 'ALUGUEL') {
    f.finalidade = finalidade;
  }
  const caracteristicas = q
    .getAll('caracteristicas')
    .map(Number)
    .filter((n) => !Number.isNaN(n));
  if (caracteristicas.length) {
    f.caracteristicas = caracteristicas;
  }
  if (q.get('q')) {
    f.q = q.get('q') ?? undefined;
  }
  return f;
}

/** Filtros, ordenação e página ficam na URL. */
@Component({
  selector: 'app-imoveis-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PaginationComponent,
    PropertyCardComponent,
    PropertyFiltersComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="topo">
      <div class="container">
        <app-page-header
          [titulo]="titulo()"
          [subtitulo]="subtitulo()"
          [migalhas]="[{ label: 'Início', link: '/' }, { label: titulo() }]"
        />
      </div>
    </div>

    <div class="container corpo">
      <aside class="filtros" [class.aberto]="filtrosAbertos()" aria-label="Filtros">
        <div class="filtros__topo">
          <h2>Filtros</h2>
          <button
            type="button"
            class="fechar"
            (click)="filtrosAbertos.set(false)"
            aria-label="Fechar filtros"
          >
            <lucide-icon [img]="i.X" [size]="20" aria-hidden="true" />
          </button>
        </div>
        <app-property-filters
          [valores]="filtro()"
          [cidades]="cidades()"
          [bairros]="bairros.valor() ?? []"
          [tipos]="tipos.valor() ?? []"
          [caracteristicas]="caracteristicas.valor() ?? []"
          [finalidadeFixa]="!!finalidade()"
          (cidadeMudou)="cidadeSelecionada.set($event)"
          (aplicar)="aplicar($event)"
        />
      </aside>

      <section class="resultados" aria-live="polite" [attr.aria-busy]="resultado.carregando()">
        <div class="barra">
          <p class="contagem">
            @if (resultado.valor(); as r) {
              <strong>{{ r.totalElements }}</strong>
              {{ r.totalElements === 1 ? 'imóvel encontrado' : 'imóveis encontrados' }}
            }
          </p>
          <div class="barra__acoes">
            <button
              appButton
              type="button"
              variante="contorno"
              tamanho="sm"
              class="abrir-filtros"
              (click)="filtrosAbertos.set(true)"
            >
              <lucide-icon [img]="i.SlidersHorizontal" [size]="16" aria-hidden="true" /> Filtros
            </button>
            <label class="sr-only" for="ordenacao">Ordenar por</label>
            <select
              id="ordenacao"
              class="native-select ordenacao"
              [value]="ordenacao()"
              (change)="ordenar($any($event.target).value)"
            >
              @for (o of ordenacoes; track o.value) {
                <option [value]="o.value">{{ o.label }}</option>
              }
            </select>
          </div>
        </div>

        @if (resultado.carregando()) {
          <div class="grid grid--3">
            @for (n of [1, 2, 3, 4, 5, 6]; track n) {
              <app-skeleton variante="card" />
            }
          </div>
        } @else if (resultado.erro()) {
          <app-empty-state
            tipo="erro"
            titulo="Não foi possível carregar os imóveis"
            [mensagem]="resultado.erro()"
          >
            <button appButton type="button" variante="contorno" (click)="resultado.recarregar()">
              Tentar novamente
            </button>
          </app-empty-state>
        } @else if (resultado.valor(); as r) {
          @if (r.content.length) {
            <div class="grid grid--3">
              @for (imovel of r.content; track imovel.id) {
                <app-property-card
                  [imovel]="imovel"
                  [favorito]="favoritos.ids().has(imovel.id)"
                  (favoritar)="favoritos.alternar($event)"
                />
              }
            </div>
            <app-pagination
              [page]="r.page"
              [totalPages]="r.totalPages"
              [totalElements]="r.totalElements"
              [size]="r.size"
              (pageChange)="irPara($event)"
            />
          } @else {
            <app-empty-state
              tipo="busca"
              titulo="Nenhum imóvel encontrado"
              mensagem="Tente ampliar a faixa de preço, trocar o bairro ou remover algumas características."
            >
              <button appButton type="button" variante="contorno" (click)="aplicar({})">
                Limpar filtros
              </button>
            </app-empty-state>
          }
        }
      </section>
    </div>
  `,
  styles: `
    .topo {
      background: var(--color-light);
      padding: var(--space-5) 0;
    }
    .corpo {
      display: grid;
      gap: var(--space-5);
      padding-top: var(--space-5);
      padding-bottom: var(--space-7);
    }
    @media (min-width: 1024px) {
      .corpo {
        grid-template-columns: 280px minmax(0, 1fr);
        align-items: start;
      }
    }
    .filtros {
      display: none;
    }
    .filtros.aberto {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 200;
      overflow-y: auto;
      padding: var(--space-4);
      background: var(--color-bg);
    }
    .filtros__topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-3);
    }
    .filtros__topo h2 {
      margin: 0;
      font-size: var(--font-size-lg);
    }
    .fechar {
      display: inline-flex;
      padding: var(--space-2);
      border: none;
      background: none;
      cursor: pointer;
    }
    @media (min-width: 1024px) {
      .filtros,
      .filtros.aberto {
        display: block;
        position: sticky;
        top: calc(var(--header-height) + var(--space-3));
        inset: auto;
        z-index: auto;
        padding: 0;
        background: none;
        max-height: calc(100dvh - var(--header-height) - 2rem);
        overflow-y: auto;
      }
      .fechar,
      .abrir-filtros {
        display: none;
      }
    }
    .resultados {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-width: 0;
    }
    .barra {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      align-items: center;
      justify-content: space-between;
    }
    .contagem {
      margin: 0;
      color: var(--color-muted);
    }
    .contagem strong {
      color: var(--color-navy);
    }
    .barra__acoes {
      display: flex;
      gap: var(--space-2);
      align-items: center;
    }
    .ordenacao {
      width: auto;
      min-width: 170px;
    }
    .resultados .grid {
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    }
  `,
})
export class ImoveisPage {
  /** Vem de `data.finalidade` nas rotas /comprar e /alugar. */
  readonly finalidade = input<Finalidade | undefined>(undefined);

  protected readonly favoritos = inject(FavoritarService);
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly imoveis = inject(ImovelService);

  protected readonly i = { SlidersHorizontal, X };
  protected readonly ordenacoes = ORDENACOES;
  protected readonly filtrosAbertos = signal(false);

  private readonly query = toSignal(this.rota.queryParamMap, { requireSync: true });
  protected readonly filtro = computed(() => filtroDaUrl(this.query(), this.finalidade()));
  protected readonly pagina = computed(() =>
    Math.max(0, Number(this.query().get('page') ?? 0) || 0),
  );
  protected readonly ordenacao = computed<OrdenacaoImoveis>(() => {
    const s = this.query().get('sort') as OrdenacaoImoveis | null;
    return ORDENACOES.some((o) => o.value === s) ? (s as OrdenacaoImoveis) : 'publicadoEm,desc';
  });

  protected readonly titulo = computed(() =>
    this.finalidade() === 'VENDA'
      ? 'Imóveis à venda'
      : this.finalidade() === 'ALUGUEL'
        ? 'Imóveis para alugar'
        : 'Todos os imóveis',
  );
  protected readonly subtitulo = computed(() =>
    this.finalidade() === 'VENDA'
      ? 'Casas, apartamentos e salas para comprar.'
      : this.finalidade() === 'ALUGUEL'
        ? 'Encontre o imóvel certo para alugar.'
        : 'Imóveis para comprar e alugar, revisados pela nossa equipe.',
  );

  protected readonly resultado = carga(
    (p) => this.imoveis.buscar(p.filtro, { page: p.pagina, size: 12, sort: p.ordenacao }),
    () => ({ filtro: this.filtro(), pagina: this.pagina(), ordenacao: this.ordenacao() }),
  );
  private readonly listaCidades = carga(() => this.catalogo.cidades().pipe(map((p) => p.content)));
  protected readonly cidades = computed(() => this.listaCidades.valor() ?? []);
  protected readonly tipos = carga(() => this.catalogo.tipos());
  protected readonly caracteristicas = carga(() => this.catalogo.caracteristicas());

  protected readonly cidadeSelecionada = signal<number | null | undefined>(undefined);
  private readonly cidadeDosBairros = computed(() => {
    const escolhida = this.cidadeSelecionada();
    return escolhida === undefined ? (this.filtro().cidadeId ?? null) : escolhida;
  });
  protected readonly bairros = carga(
    (id: number | null) => (id ? this.catalogo.bairros(id) : of([])),
    () => this.cidadeDosBairros(),
  );

  protected aplicar(filtro: FiltroImoveis): void {
    this.filtrosAbertos.set(false);
    this.cidadeSelecionada.set(undefined);
    const { finalidade, ...resto } = filtro;
    const queryParams: Record<string, unknown> = {
      ...resto,
      sort: this.ordenacao() === 'publicadoEm,desc' ? undefined : this.ordenacao(),
    };
    if (!this.finalidade() && finalidade) {
      queryParams['finalidade'] = finalidade;
    }
    void this.router.navigate([], { relativeTo: this.rota, queryParams });
  }

  protected ordenar(sort: OrdenacaoImoveis): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { sort, page: null },
      queryParamsHandling: 'merge',
    });
  }

  protected irPara(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { page: page || null },
      queryParamsHandling: 'merge',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
