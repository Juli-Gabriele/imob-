import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  switchMap,
} from 'rxjs';

import {
  AtivarContaRequest,
  Conta,
  LoginRequest,
  Papel,
  RedefinirSenhaRequest,
  RegistroRequest,
  TokenResponse,
} from '../../shared/models';
import { BASE_AREA } from '../../shared/utils/areas';
import { API_CONFIG, apiPath } from '../config/api.config';

/** Quem tem mais de um papel vai para o painel do de maior prioridade. */
const PRIORIDADE: Papel[] = ['ADMIN', 'CORRETOR', 'PROPRIETARIO', 'CLIENTE'];

/** Access token só em memória; o refresh token fica num cookie HttpOnly enviado em `/auth/*`. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);
  private readonly router = inject(Router);

  private readonly _usuario = signal<Conta | null>(null);
  private accessToken: string | null = null;
  private renovacao$: Observable<string | null> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly logado = computed(() => this._usuario() !== null);
  readonly papelPrincipal = computed<Papel | null>(() => {
    const papeis = this._usuario()?.papeis ?? [];
    return PRIORIDADE.find((p) => papeis.includes(p)) ?? null;
  });
  readonly nomeExibicao = computed(() => {
    const u = this._usuario();
    return (
      u?.nome ??
      u?.cliente?.nome ??
      u?.proprietario?.nomeRazao ??
      u?.corretor?.nome ??
      u?.email ??
      ''
    );
  });
  readonly painelUrl = computed(() => {
    const p = this.papelPrincipal();
    return p ? `${BASE_AREA[p]}/dashboard` : '/';
  });

  token(): string | null {
    return this.accessToken;
  }

  tem(papel: Papel): boolean {
    return this._usuario()?.papeis.includes(papel) ?? false;
  }

  iniciar(): Promise<void> {
    return firstValueFrom(this.renovar().pipe(map(() => undefined)));
  }

  login(req: LoginRequest): Observable<Conta> {
    return this.http
      .post<TokenResponse>(apiPath(this.config, '/auth/login'), req)
      .pipe(map((r) => this.abrirSessao(r)));
  }

  registrar(req: RegistroRequest): Observable<Conta> {
    return this.http
      .post<Conta>(apiPath(this.config, '/auth/register'), req)
      .pipe(switchMap(() => this.login({ email: req.email, senha: req.senha })));
  }

  /** Chamadas simultâneas compartilham a mesma requisição. Devolve null se a sessão acabou. */
  renovar(): Observable<string | null> {
    if (!this.renovacao$) {
      this.renovacao$ = this.http
        .post<TokenResponse>(apiPath(this.config, '/auth/refresh'), {})
        .pipe(
          map((r) => {
            this.abrirSessao(r);
            return r.accessToken;
          }),
          catchError(() => {
            this.limpar();
            return of(null);
          }),
          finalize(() => (this.renovacao$ = null)),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }
    return this.renovacao$;
  }

  logout(): void {
    this.http
      .post<void>(apiPath(this.config, '/auth/logout'), {})
      .pipe(catchError(() => of(undefined)))
      .subscribe(() => {
        this.limpar();
        void this.router.navigateByUrl('/');
      });
  }

  esqueciSenha(email: string): Observable<void> {
    return this.http.post<void>(apiPath(this.config, '/auth/forgot-password'), { email });
  }

  redefinirSenha(req: RedefinirSenhaRequest): Observable<void> {
    return this.http.post<void>(apiPath(this.config, '/auth/reset-password'), req);
  }

  /** Lead cadastrado pelo corretor define a senha com o token do convite. */
  ativarConta(req: AtivarContaRequest): Observable<Conta> {
    return this.http.post<Conta>(apiPath(this.config, '/auth/activate'), req);
  }

  atualizarConta(conta: Conta): void {
    this._usuario.set(conta);
  }

  limpar(): void {
    this.accessToken = null;
    this._usuario.set(null);
  }

  /** `returnUrl` só se for caminho interno (`//` levaria a outro domínio) e o perfil puder acessá-lo. */
  destinoAposLogin(returnUrl: string | null | undefined): string {
    if (
      returnUrl &&
      returnUrl.startsWith('/') &&
      !returnUrl.startsWith('//') &&
      this.podeAcessar(returnUrl)
    ) {
      return returnUrl;
    }
    return this.painelUrl();
  }

  private podeAcessar(url: string): boolean {
    const area = (Object.entries(BASE_AREA) as [Papel, string][]).find(([, prefixo]) =>
      url.startsWith(prefixo),
    );
    return !area || this.tem(area[0]);
  }

  private abrirSessao(r: TokenResponse): Conta {
    this.accessToken = r.accessToken;
    this._usuario.set(r.conta);
    return r.conta;
  }
}
