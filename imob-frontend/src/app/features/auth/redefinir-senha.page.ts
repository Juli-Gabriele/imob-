import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { confirmarSenhaValidator, senhaForteValidator } from '../../shared/validators/validators';

@Component({
  selector: 'app-redefinir-senha-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, FormFieldComponent],
  template: `
    <div class="auth-pagina">
      <div class="auth-card">
        <h1>Criar nova senha</h1>
        @if (!token()) {
          <p class="alerta-erro" role="alert">Link inválido. Peça um novo link de recuperação.</p>
          <p class="auth-rodape">
            <a class="link" routerLink="/recuperar-senha">Pedir novo link</a>
          </p>
        } @else if (concluido()) {
          <p class="subtitulo">Senha alterada! Entre com a nova senha.</p>
          <a appButton [bloco]="true" routerLink="/login">Ir para o login</a>
        } @else {
          <p class="subtitulo">
            Escolha uma senha com pelo menos 8 caracteres, com letra e número.
          </p>
          <form class="stack" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
            @if (erro()) {
              <p class="alerta-erro" role="alert">{{ erro() }}</p>
            }
            <app-form-field
              label="Nova senha"
              fieldId="red-senha"
              [control]="form.controls.senha"
              [obrigatorio]="true"
            >
              <input
                id="red-senha"
                class="input"
                type="password"
                formControlName="senha"
                autocomplete="new-password"
              />
            </app-form-field>
            <app-form-field
              label="Confirmar senha"
              fieldId="red-conf"
              [control]="form.controls.confirmacao"
              [obrigatorio]="true"
            >
              <input
                id="red-conf"
                class="input"
                type="password"
                formControlName="confirmacao"
                autocomplete="new-password"
              />
            </app-form-field>
            <button appButton type="submit" [bloco]="true" [carregando]="enviando()">
              Salvar nova senha
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class RedefinirSenhaPage {
  readonly token = input<string>();

  private readonly auth = inject(AuthService);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
    },
    { validators: confirmarSenhaValidator() },
  );
  protected readonly enviando = signal(false);
  protected readonly concluido = signal(false);
  protected readonly erro = signal('');

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.auth
      .redefinirSenha({ token: this.token() ?? '', novaSenha: this.form.getRawValue().senha })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.concluido.set(true);
        },
        error: (e: unknown) => {
          this.enviando.set(false);
          this.erro.set(mensagemDeErro(e));
        },
      });
  }
}
