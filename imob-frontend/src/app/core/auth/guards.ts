import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Papel } from '../../shared/models';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_rota, estado) => {
  const auth = inject(AuthService);
  if (auth.logado()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: estado.url } });
};

/** A permissão definitiva é sempre do backend. */
export function roleGuard(papeis: Papel[]): CanActivateFn {
  return (_rota, estado) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.logado()) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: estado.url } });
    }
    return papeis.some((p) => auth.tem(p)) ? true : router.createUrlTree(['/acesso-negado']);
  };
}

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado() ? inject(Router).parseUrl(auth.painelUrl()) : true;
};
