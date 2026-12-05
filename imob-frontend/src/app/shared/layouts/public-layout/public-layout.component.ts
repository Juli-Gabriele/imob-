import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { FooterComponent } from '../../components/footer/footer.component';
import { NavbarComponent } from '../../components/navbar/navbar.component';

/** Layout das páginas públicas: navbar (com o usuário logado), conteúdo e rodapé. */
@Component({
  selector: 'app-public-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
    <app-navbar [usuario]="usuario()" (sair)="auth.logout()" />
    <main id="conteudo" class="conteudo" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .conteudo { flex: 1; outline: none; }
  `,
})
export class PublicLayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly usuario = computed(() =>
    this.auth.logado() ? { nome: this.auth.nomeExibicao(), painelUrl: this.auth.painelUrl() } : null,
  );
}
