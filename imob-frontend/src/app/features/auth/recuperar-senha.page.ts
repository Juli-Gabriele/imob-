import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

/** A resposta é sempre a mesma, exista ou não a conta. */
@Component({
  selector: 'app-recuperar-senha-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, FormFieldComponent],
  template: `
    <div class="auth-pagina">
      <div class="auth-card">
        <h1>Recuperar senha</h1>
        @if (enviado()) {
          <p class="subtitulo">
            Se houver uma conta com este e-mail, você vai receber um link para criar uma nova senha.
            O link vale por 30 minutos.
          </p>
          <a appButton [bloco]="true" routerLink="/login">Voltar para o login</a>
        } @else {
          <p class="subtitulo">
            Informe o e-mail da sua conta e enviaremos um link para redefinir a senha.
          </p>
          <form class="stack" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
            @if (erro()) {
              <p class="alerta-erro" role="alert">{{ erro() }}</p>
            }
            <app-form-field
              label="E-mail"
              fieldId="rec-email"
              [control]="form.controls.email"
              [obrigatorio]="true"
            >
              <input
                id="rec-email"
                class="input"
                type="email"
                formControlName="email"
                autocomplete="email"
              />
            </app-form-field>
            <button appButton type="submit" [bloco]="true" [carregando]="enviando()">
              Enviar link
            </button>
          </form>
          <p class="auth-rodape"><a class="link" routerLink="/login">Lembrei a senha</a></p>
        }
      </div>
    </div>
  `,
})
export class RecuperarSenhaPage {
  private readonly auth = inject(AuthService);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly erro = signal('');

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.auth.esqueciSenha(this.form.getRawValue().email).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
