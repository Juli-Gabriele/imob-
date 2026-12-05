import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, switchMap, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { API_CONFIG } from '../config/api.config';
import { LoadingService } from '../services/loading.service';
import { NotificationToastService } from '../services/notification-toast.service';

function ehDaApi(req: HttpRequest<unknown>, apiUrl: string): boolean {
  return req.url.startsWith(apiUrl);
}

function ehDeAuth(req: HttpRequest<unknown>, apiUrl: string): boolean {
  return req.url.startsWith(`${apiUrl}/auth/`);
}

/**
 * Credenciais: envia o cookie de refresh nas chamadas de `/auth/*` (`withCredentials`) e o
 * access token em `Authorization: Bearer` nas demais. Num 401, tenta renovar a sessão uma
 * vez e repete a requisição; se não der, limpa a sessão e leva ao login preservando a URL.
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(API_CONFIG);
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!ehDaApi(req, config.apiUrl)) {
    return next(req);
  }
  const comCredenciais = (token: string | null) =>
    req.clone({
      withCredentials: true,
      setHeaders: token && !ehDeAuth(req, config.apiUrl) ? { Authorization: `Bearer ${token}` } : {},
    });

  return next(comCredenciais(auth.token())).pipe(
    catchError((erro: unknown) => {
      if (!(erro instanceof HttpErrorResponse) || erro.status !== 401 || ehDeAuth(req, config.apiUrl)) {
        return throwError(() => erro);
      }
      return auth.renovar().pipe(
        switchMap((token) => {
          if (!token) {
            // renovar() já limpou a sessão.
            void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
            return throwError(() => erro);
          }
          return next(comCredenciais(token));
        }),
      );
    }),
  );
};

/**
 * Erros globais: 403 de navegação → `/acesso-negado`; sem conexão e 5xx → aviso genérico.
 * 400, 404, 409 e 422 ficam para a tela tratar (mensagem do backend, erros por campo).
 * Nunca transforma uma falha em sucesso.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(NotificationToastService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse) {
        if (erro.status === 0) {
          toast.erro('Sem conexão com o servidor. Verifique sua internet e tente novamente.');
        } else if (erro.status >= 500) {
          toast.erro('Ocorreu um erro inesperado no servidor. Tente novamente em instantes.');
        } else if (erro.status === 403) {
          if (req.method === 'GET') {
            void router.navigateByUrl('/acesso-negado');
          } else {
            toast.erro('Seu perfil não tem permissão para esta ação.');
          }
        } else if (erro.status === 429) {
          toast.alerta('Muitas tentativas seguidas. Aguarde um minuto e tente de novo.');
        }
      }
      return throwError(() => erro);
    }),
  );
};

/** Conta as requisições em andamento para a barra de progresso global. */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.iniciar();
  return next(req).pipe(finalize(() => loading.finalizar()));
};
