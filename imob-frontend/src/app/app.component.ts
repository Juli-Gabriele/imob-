import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthService } from './core/auth/auth.service';
import { ClienteService } from './core/services/cliente.service';
import { NotificacaoService } from './core/services/comunicacao.service';
import { LoadingService } from './core/services/loading.service';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';
import { ToastComponent } from './shared/components/toast/toast.component';

/** Componente raiz: rotas, barra de progresso, toasts e diálogo de confirmação globais. */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ToastComponent, ConfirmDialogComponent],
  template: `
    @if (loading.carregando()) {
      <div class="progresso" role="progressbar" aria-label="Carregando"></div>
    }
    <router-outlet />
    <app-toast />
    <app-confirm-dialog />
  `,
  styles: `
    .progresso {
      position: fixed; inset: 0 0 auto; height: 3px; z-index: 1000; overflow: hidden;
      background: var(--color-primary-soft);
    }
    .progresso::after {
      content: ''; position: absolute; inset: 0; width: 40%;
      background: var(--color-primary); animation: correr 1s ease-in-out infinite;
    }
    @keyframes correr { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
  `,
})
export class AppComponent {
  protected readonly loading = inject(LoadingService);

  constructor() {
    const auth = inject(AuthService);
    const cliente = inject(ClienteService);
    const notificacoes = inject(NotificacaoService);
    // Ao entrar ou sair: favoritos (corações dos cards) e contador do sino.
    effect(() => {
      const usuario = auth.usuario();
      if (usuario?.papeis.includes('CLIENTE')) {
        cliente.carregarFavoritosIds();
      } else {
        cliente.limparFavoritosIds();
      }
      if (usuario) {
        notificacoes.atualizarContador();
      } else {
        notificacoes.naoLidas.set(0);
      }
    });
  }
}
