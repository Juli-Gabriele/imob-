import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erros';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { confirmarSenhaValidator, senhaForteValidator } from '../../shared/validators/validators';

@Component({
  selector: 'app-ativar-conta-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, ButtonComponent, FormFieldComponent],
  template: `
    <div class="auth-pagina">
      <div class="auth-card">
        <h1>Ativar conta</h1>
        @if (!token()) {
          <p class="alerta-erro" role="alert">
            Link inválido. Peça ao seu corretor um novo convite.
          </p>
        } @else if (concluido()) {
          <p class="subtitulo">Conta ativada! Entre com o seu e-mail e a senha que você criou.</p>
          <a appButton [bloco]="true" routerLink="/login">Ir para o login</a>
        } @else {
          <p class="subtitulo">Crie uma senha com pelo menos 8 caracteres, com letra e número.</p>
          <form class="stack" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
            @if (erro()) {
              <p class="alerta-erro" role="alert">{{ erro() }}</p>
            }
            <app-form-field
              label="Senha"
              fieldId="atv-senha"
              [control]="form.controls.senha"
              [obrigatorio]="true"
            >
              <input
                id="atv-senha"
                class="input"
                type="password"
                formControlName="senha"
                autocomplete="new-password"
              />
            </app-form-field>
            <app-form-field
              label="Confirmar senha"
              fieldId="atv-conf"
              [control]="form.controls.confirmacao"
              [obrigatorio]="true"
            >
              <input
                id="atv-conf"
                class="input"
                type="password"
                formControlName="confirmacao"
                autocomplete="new-password"
              />
            </app-form-field>
            <label class="checkbox">
              <input type="checkbox" formControlName="aceiteTermos" />
              Li e aceito os termos de uso e a política de privacidade.
            </label>
            @if (form.controls.aceiteTermos.touched && form.controls.aceiteTermos.invalid) {
              <p class="texto-erro">É preciso aceitar os termos para ativar a conta.</p>
            }
            <button appButton type="submit" [bloco]="true" [carregando]="enviando()">
              Ativar conta
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class AtivarContaPage {
  readonly token = input<string>();

  private readonly auth = inject(AuthService);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
      aceiteTermos: [false, Validators.requiredTrue],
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
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.auth
      .ativarConta({ token: this.token() ?? '', senha: v.senha, aceiteTermos: v.aceiteTermos })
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
