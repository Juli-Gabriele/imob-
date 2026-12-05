import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ImovelResumo } from '../../shared/models';
import { AuthService } from '../auth/auth.service';
import { mensagemDeErro } from '../http/erros';
import { ClienteService } from './cliente.service';
import { NotificationToastService } from './notification-toast.service';

/** Coração dos cards: visitante vai para o login; só cliente favorita. */
@Injectable({ providedIn: 'root' })
export class FavoritarService {
  private readonly auth = inject(AuthService);
  private readonly cliente = inject(ClienteService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationToastService);

  readonly ids = this.cliente.favoritosIds;

  alternar(imovel: Pick<ImovelResumo, 'id' | 'titulo'>): void {
    if (!this.auth.logado()) {
      this.toast.info('Entre como cliente para salvar favoritos.');
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    if (!this.auth.tem('CLIENTE')) {
      this.toast.alerta('Favoritos são exclusivos para contas de cliente.');
      return;
    }
    const favorito = this.ids().has(imovel.id);
    const acao = favorito
      ? this.cliente.desfavoritar(imovel.id)
      : this.cliente.favoritar(imovel.id);
    acao.subscribe({
      next: () =>
        this.toast.sucesso(favorito ? 'Removido dos favoritos.' : 'Adicionado aos favoritos.'),
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }
}
