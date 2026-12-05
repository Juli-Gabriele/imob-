import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ClienteService } from '../../core/services/cliente.service';
import { FavoritarService } from '../../core/services/favoritar.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-favoritos-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    PaginationComponent,
    PropertyCardComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header titulo="Favoritos" subtitulo="Os imóveis que você salvou para ver depois." />
      @if (lista.carregando()) {
        <div class="grid grid--3">
          @for (n of [1, 2, 3]; track n) {
            <app-skeleton variante="card" />
          }
        </div>
      } @else if (lista.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="lista.erro()">
          <button appButton type="button" variante="contorno" (click)="lista.recarregar()">
            Tentar novamente
          </button>
        </app-empty-state>
      } @else if (lista.valor(); as p) {
        @if (visiveis().length) {
          <div class="grid grid--3">
            @for (f of visiveis(); track f.imovel.id) {
              <div class="item" [class.indisponivel]="!f.disponivel">
                <app-property-card
                  [imovel]="f.imovel"
                  [favorito]="true"
                  [selo]="f.disponivel ? '' : 'Indisponível'"
                  (favoritar)="favoritos.alternar($event)"
                />
              </div>
            }
          </div>
          <app-pagination
            [page]="p.page"
            [totalPages]="p.totalPages"
            [totalElements]="p.totalElements"
            [size]="p.size"
            (pageChange)="pagina.set($event)"
          />
        } @else {
          <app-empty-state
            titulo="Nenhum favorito ainda"
            mensagem="Toque no coração dos imóveis para salvá-los aqui."
          >
            <a appButton routerLink="/imoveis">Buscar imóveis</a>
          </app-empty-state>
        }
      }
    </div>
  `,
  styles: `
    .indisponivel {
      opacity: 0.6;
    }
  `,
})
export class FavoritosPage {
  private readonly cliente = inject(ClienteService);
  protected readonly favoritos = inject(FavoritarService);
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (page: number) => this.cliente.favoritos({ page, size: 12 }),
    () => this.pagina(),
  );
  /** Esconde na hora os que acabaram de ser desfavoritados. */
  protected readonly visiveis = computed(() =>
    (this.lista.valor()?.content ?? []).filter((f) => this.favoritos.ids().has(f.imovel.id)),
  );
}
