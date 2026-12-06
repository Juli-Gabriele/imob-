import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Check, CircleAlert, LucideAngularModule, X } from 'lucide-angular';
import { catchError, of } from 'rxjs';

import { codigoDeErro } from '../../core/http/erros';
import { ClienteService } from '../../core/services/cliente.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { Criterio, Page, Recomendacao } from '../../shared/models';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

const NOMES_CRITERIO: Record<Criterio, string> = {
  PRECO: 'Preço',
  LOCALIZACAO: 'Localização',
  TIPO: 'Tipo',
  QUARTOS: 'Quartos',
  CARACTERISTICAS: 'Características',
  BANHEIROS: 'Banheiros',
  VAGAS: 'Vagas',
  AREA: 'Área',
} as Record<Criterio, string>;

@Component({
  selector: 'app-compativeis-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PaginationComponent,
    SkeletonComponent,
    MoedaBrlPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Imóveis compatíveis"
        subtitulo="Ordenados pela nota de compatibilidade com as suas preferências."
      >
        <a appButton variante="contorno" routerLink="/cliente/preferencias">Editar preferências</a>
      </app-page-header>

      @if (lista.carregando()) {
        @for (n of [1, 2, 3]; track n) {
          <app-skeleton variante="bloco" [altura]="160" />
        }
      } @else if (lista.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="lista.erro()">
          <button appButton type="button" variante="contorno" (click)="lista.recarregar()">
            Tentar novamente
          </button>
        </app-empty-state>
      } @else if (lista.valor() === null) {
        <app-empty-state
          titulo="Cadastre suas preferências"
          mensagem="Diga o que procura para calcularmos a compatibilidade de cada imóvel."
        >
          <a appButton routerLink="/cliente/preferencias">Cadastrar preferências</a>
        </app-empty-state>
      } @else if (lista.valor(); as p) {
        <ul class="lista">
          @for (r of p.content; track r.imovel.id) {
            <li class="card item">
              <a class="foto" [routerLink]="['/imoveis', r.imovel.id]">
                <img
                  [src]="r.imovel.capaUrl | foto | async"
                  [alt]="r.imovel.titulo"
                  loading="lazy"
                />
              </a>
              <div class="info">
                <a class="link titulo" [routerLink]="['/imoveis', r.imovel.id]">{{
                  r.imovel.titulo
                }}</a>
                <p class="muted">
                  {{ r.imovel.bairro }}, {{ r.imovel.cidade }} - {{ r.imovel.uf }} ·
                  {{ r.imovel.quartos }} {{ r.imovel.quartos === 1 ? 'quarto' : 'quartos' }}
                </p>
                <p class="preco">
                  {{
                    (r.finalidadeAvaliada === 'ALUGUEL'
                      ? r.imovel.valorAluguel
                      : r.imovel.precoVenda
                    ) | moedaBrl: true
                  }}{{ r.finalidadeAvaliada === 'ALUGUEL' ? '/mês' : '' }}
                </p>
                <ul class="criterios">
                  @for (c of r.atendidos; track c.criterio) {
                    <li class="ok">
                      <lucide-icon [img]="i.Check" [size]="14" aria-hidden="true" />
                      {{ nome(c.criterio) }}
                    </li>
                  }
                  @for (c of r.parcialmenteAtendidos; track c.criterio) {
                    <li class="parcial">
                      <lucide-icon [img]="i.CircleAlert" [size]="14" aria-hidden="true" />
                      {{ nome(c.criterio) }} (parcial)
                    </li>
                  }
                  @for (c of r.naoAtendidos; track c.criterio) {
                    <li class="nao">
                      <lucide-icon [img]="i.X" [size]="14" aria-hidden="true" />
                      {{ nome(c.criterio) }}
                    </li>
                  }
                </ul>
              </div>
              <div
                class="nota"
                [class]="'nota ' + faixa(r.nota)"
                [attr.aria-label]="'Compatibilidade ' + r.nota + '%'"
              >
                <strong>{{ r.nota }}%</strong>
                <span>compatível</span>
              </div>
            </li>
          } @empty {
            <app-empty-state
              tipo="busca"
              titulo="Nenhum imóvel compatível"
              mensagem="Amplie a faixa de preço, as cidades ou desmarque o preço máximo rígido."
            />
          }
        </ul>
        @if (p.content.length) {
          <p class="muted aviso">{{ p.content[0].aviso }}</p>
          <app-pagination
            [page]="p.page"
            [totalPages]="p.totalPages"
            [totalElements]="p.totalElements"
            [size]="p.size"
            (pageChange)="pagina.set($event)"
          />
        }
      }
    </div>
  `,
  styles: `
    .lista {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .item {
      display: grid;
      grid-template-columns: 1fr;
      gap: var(--space-4);
      align-items: center;
      padding: var(--space-3);
    }
    @media (min-width: 768px) {
      .item {
        grid-template-columns: 200px 1fr 110px;
      }
    }
    .foto img {
      width: 100%;
      height: 140px;
      object-fit: cover;
      border-radius: var(--radius-field);
      display: block;
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      min-width: 0;
    }
    .titulo {
      font-size: var(--font-size-lg);
    }
    .info p {
      margin: 0;
    }
    .preco {
      font-weight: 700;
      color: var(--color-primary);
    }
    .criterios {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
      margin: var(--space-1) 0 0;
      padding: 0;
      list-style: none;
    }
    .criterios li {
      display: inline-flex;
      gap: 4px;
      align-items: center;
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      font-size: var(--font-size-xs);
      font-weight: 600;
    }
    .ok {
      background: var(--color-success-soft);
      color: var(--color-success);
    }
    .parcial {
      background: var(--color-warning-soft);
      color: var(--color-warning);
    }
    .nao {
      background: var(--color-danger-soft);
      color: var(--color-danger);
    }
    .nota {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100px;
      height: 100px;
      justify-self: center;
      border-radius: 50%;
      border: 6px solid;
    }
    .nota strong {
      font-size: var(--font-size-xl);
      line-height: 1;
    }
    .nota span {
      font-size: var(--font-size-xs);
      color: var(--color-muted);
    }
    .alta {
      border-color: var(--color-success);
      color: var(--color-success);
    }
    .media {
      border-color: var(--color-warning);
      color: var(--color-warning);
    }
    .baixa {
      border-color: var(--color-border);
      color: var(--color-muted);
    }
    .aviso {
      margin: 0;
      font-size: var(--font-size-sm);
    }
  `,
})
export class CompativeisPage {
  private readonly cliente = inject(ClienteService);
  protected readonly i = { Check, CircleAlert, X };
  protected readonly pagina = signal(0);
  /** null = preferências ainda não cadastradas. */
  protected readonly lista = carga(
    (page: number) =>
      this.cliente.recomendacoes({ page, size: 10 }).pipe(
        catchError((e: unknown) => {
          if (codigoDeErro(e) === 'PREFERENCIAS_NAO_CADASTRADAS') {
            return of(null as Page<Recomendacao> | null);
          }
          throw e;
        }),
      ),
    () => this.pagina(),
  );
  protected readonly total = computed(() => this.lista.valor()?.totalElements ?? 0);

  protected nome(c: Criterio): string {
    return NOMES_CRITERIO[c] ?? c;
  }

  protected faixa(nota: number): string {
    return nota >= 80 ? 'alta' : nota >= 60 ? 'media' : 'baixa';
  }
}
