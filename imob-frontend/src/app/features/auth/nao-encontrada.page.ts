import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-nao-encontrada-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  template: `
    <div class="auth-pagina">
      <div class="auth-card centro">
        <p class="codigo">404</p>
        <h1>Página não encontrada</h1>
        <p class="subtitulo">O endereço pode ter mudado ou o anúncio saiu do ar.</p>
        <div class="row">
          <a appButton routerLink="/imoveis">Buscar imóveis</a>
          <a appButton variante="contorno" routerLink="/">Página inicial</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .centro {
      text-align: center;
    }
    .centro .row {
      justify-content: center;
    }
    .codigo {
      margin: 0;
      font-size: 4rem;
      font-weight: 800;
      line-height: 1;
      color: var(--color-primary);
    }
  `,
})
export class NaoEncontradaPage {}
