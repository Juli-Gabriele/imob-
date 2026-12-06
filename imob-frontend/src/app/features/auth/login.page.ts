import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Eye, EyeOff, LucideAngularModule } from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    FormFieldComponent,
  ],
  template: `
    <div class="auth-pagina">
      <div class="auth-card">
        <h1>Entrar</h1>
        <p class="subtitulo">Acesse sua conta para acompanhar visitas, propostas e negociações.</p>

        <form class="stack" [formGroup]="form" (ngSubmit)="entrar()" novalidate>
          @if (erro()) {
            <p class="alerta-erro" role="alert">{{ erro() }}</p>
          }
          <app-form-field
            label="E-mail"
            fieldId="login-email"
            [control]="form.controls.email"
            [obrigatorio]="true"
          >
            <input
              id="login-email"
              class="input"
              type="email"
              formControlName="email"
              autocomplete="username"
              aria-describedby="login-email-msg"
            />
          </app-form-field>
          <app-form-field
            label="Senha"
            fieldId="login-senha"
            [control]="form.controls.senha"
            [obrigatorio]="true"
          >
            <div class="senha">
              <input
                id="login-senha"
                class="input"
                [type]="verSenha() ? 'text' : 'password'"
                formControlName="senha"
                autocomplete="current-password"
                aria-describedby="login-senha-msg"
              />
              <button
                type="button"
                class="ver"
                (click)="verSenha.set(!verSenha())"
                [attr.aria-label]="verSenha() ? 'Ocultar senha' : 'Mostrar senha'"
              >
                <lucide-icon [img]="verSenha() ? i.EyeOff : i.Eye" [size]="18" aria-hidden="true" />
              </button>
            </div>
          </app-form-field>
          <div class="linha">
            <span></span>
            <a class="link" routerLink="/recuperar-senha">Esqueci minha senha</a>
          </div>
          <button appButton type="submit" tamanho="lg" [bloco]="true" [carregando]="enviando()">
            Entrar
          </button>
        </form>

        <div class="cadastro">
          <p>Ainda não tem conta?</p>
          <div class="cadastro__opcoes">
            <a class="cadastro__opcao" routerLink="/cadastro/cliente">
              <strong>Sou cliente</strong>
              <span>Quero comprar ou alugar</span>
            </a>
            <a class="cadastro__opcao" routerLink="/cadastro/proprietario">
              <strong>Sou proprietário</strong>
              <span>Quero anunciar meu imóvel</span>
            </a>
            <a class="cadastro__opcao" routerLink="/cadastro/corretor">
              <strong>Sou corretor</strong>
              <span>Tenho CRECI e quero atender</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .senha {
      position: relative;
    }
    .senha .input {
      padding-right: 2.75rem;
    }
    .ver {
      position: absolute;
      top: 50%;
      right: var(--space-2);
      transform: translateY(-50%);
      display: inline-flex;
      padding: var(--space-1);
      border: none;
      background: none;
      color: var(--color-muted);
      cursor: pointer;
      border-radius: 6px;
    }
    .linha {
      display: flex;
      justify-content: space-between;
      font-size: var(--font-size-sm);
      margin-top: calc(-1 * var(--space-2));
    }
    .cadastro {
      margin-top: var(--space-5);
      padding-top: var(--space-4);
      border-top: 1px solid var(--color-border);
      text-align: center;
    }
    .cadastro p {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-sm);
    }
    .cadastro__opcoes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: var(--space-2);
    }
    .cadastro__opcao {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: var(--space-3);
      border: 2px solid var(--color-border);
      border-radius: var(--radius-field);
      color: inherit;
      text-decoration: none;
      transition: border-color var(--transition);
    }
    .cadastro__opcao:hover {
      border-color: var(--color-primary);
    }
    .cadastro__opcao strong {
      color: var(--color-navy);
      font-size: var(--font-size-sm);
    }
    .cadastro__opcao span {
      font-size: var(--font-size-xs);
      color: var(--color-muted);
    }
  `,
})
export class LoginPage {
  readonly returnUrl = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly i = { Eye, EyeOff };
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');
  protected readonly verSenha = signal(false);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  protected entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.enviando.set(false);
        void this.router.navigateByUrl(this.auth.destinoAposLogin(this.returnUrl()));
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível entrar. Tente novamente.'));
      },
    });
  }
}
