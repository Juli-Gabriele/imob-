import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, ShieldAlert } from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-acesso-negado-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule, ButtonComponent],
  template: `
    <div class="auth-pagina">
      <div class="auth-card centro">
        <span class="icone"><lucide-icon [img]="icone" [size]="32" aria-hidden="true" /></span>
        <h1>Acesso negado</h1>
        <p class="subtitulo">Seu perfil não tem permissão para acessar esta página.</p>
        <div class="row">
          @if (auth.logado()) {
            <a appButton [routerLink]="auth.painelUrl()">Ir para o meu painel</a>
          } @else {
            <a appButton routerLink="/login">Entrar</a>
          }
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
    .icone {
      display: inline-grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin-bottom: var(--space-3);
      border-radius: 50%;
      background: var(--color-warning-soft);
      color: var(--color-warning);
    }
  `,
})
export class AcessoNegadoPage {
  protected readonly auth = inject(AuthService);
  protected readonly icone = ShieldAlert;
}
