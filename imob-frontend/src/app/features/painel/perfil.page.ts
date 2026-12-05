import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AuthService } from '../../core/auth/auth.service';
import { aplicarErrosDeCampo, mensagemDeErro } from '../../core/http/erros';
import { ContaService } from '../../core/services/gestao.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { EditarContaRequest } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { somenteDigitos } from '../../shared/validators/documentos';
import {
  confirmarSenhaValidator,
  cpfValidator,
  senhaForteValidator,
  telefoneValidator,
} from '../../shared/validators/validators';

@Component({
  selector: 'app-perfil-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormFieldComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Meu perfil"
        subtitulo="Mantenha seus dados de contato atualizados."
      />

      @if (conta(); as c) {
        <section class="card resumo">
          <span class="avatar" aria-hidden="true">{{ iniciais() }}</span>
          <div>
            <h2>{{ auth.nomeExibicao() }}</h2>
            <p class="muted">{{ c.email }} · conta criada {{ c.criadoEm | dataHora: 'data' }}</p>
            <div class="selos">
              @for (p of c.papeis; track p) {
                <app-status-badge [status]="p" />
              }
              @if (c.proprietario) {
                <app-status-badge [status]="c.proprietario.verificacao" />
              }
            </div>
          </div>
        </section>

        <form class="card stack" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
          <h2 class="secao-titulo">Dados pessoais</h2>
          <div class="grid grid--2">
            <app-form-field
              [label]="c.proprietario?.tipoPessoa === 'PJ' ? 'Razão social' : 'Nome'"
              fieldId="pf-nome"
              [control]="form.controls.nome"
              [obrigatorio]="true"
            >
              <input id="pf-nome" class="input" formControlName="nome" autocomplete="name" />
            </app-form-field>
            @if (c.cliente) {
              <app-form-field
                label="CPF"
                fieldId="pf-cpf"
                [control]="form.controls.cpf"
                [hint]="
                  c.cliente.cpf
                    ? 'O CPF não pode ser alterado.'
                    : 'Necessário para enviar propostas.'
                "
              >
                <input
                  id="pf-cpf"
                  class="input"
                  formControlName="cpf"
                  inputmode="numeric"
                  placeholder="000.000.000-00"
                />
              </app-form-field>
              <app-form-field label="Data de nascimento" fieldId="pf-nasc">
                <input id="pf-nasc" class="input" type="date" formControlName="dataNascimento" />
              </app-form-field>
            }
            @if (c.corretor) {
              <app-form-field label="CRECI" fieldId="pf-creci">
                <input
                  id="pf-creci"
                  class="input"
                  [value]="c.corretor.creci + '/' + c.corretor.creciUf"
                  disabled
                />
              </app-form-field>
            }
            @if (!ehAdmin()) {
              <app-form-field label="Telefone" fieldId="pf-tel" [control]="form.controls.telefone">
                <input
                  id="pf-tel"
                  class="input"
                  type="tel"
                  formControlName="telefone"
                  autocomplete="tel"
                />
              </app-form-field>
            }
            @if (c.proprietario) {
              <app-form-field label="Endereço para contato" fieldId="pf-end">
                <input id="pf-end" class="input" formControlName="enderecoContato" />
              </app-form-field>
            }
          </div>
          @if (c.corretor) {
            <label class="checkbox"
              ><input type="checkbox" formControlName="disponivel" /> Disponível para receber novos
              atendimentos</label
            >
          }
          <div>
            <button appButton type="submit" [carregando]="salvando()">Salvar alterações</button>
          </div>
        </form>

        <form class="card stack" [formGroup]="formEmail" (ngSubmit)="trocarEmail()" novalidate>
          <h2 class="secao-titulo">Alterar e-mail</h2>
          <p class="muted">O e-mail é o seu login. Confirme com a senha atual.</p>
          <div class="grid grid--3">
            <app-form-field label="E-mail atual" fieldId="pe-atual">
              <input id="pe-atual" class="input" [value]="c.email" readonly />
            </app-form-field>
            <app-form-field
              label="Novo e-mail"
              fieldId="pe-novo"
              [control]="formEmail.controls.novoEmail"
              [obrigatorio]="true"
            >
              <input
                id="pe-novo"
                class="input"
                type="email"
                formControlName="novoEmail"
                autocomplete="email"
              />
            </app-form-field>
            <app-form-field
              label="Senha atual"
              fieldId="pe-senha"
              [control]="formEmail.controls.senhaAtual"
              [obrigatorio]="true"
            >
              <input
                id="pe-senha"
                class="input"
                type="password"
                formControlName="senhaAtual"
                autocomplete="current-password"
              />
            </app-form-field>
          </div>
          <div>
            <button appButton type="submit" variante="secundario" [carregando]="trocandoEmail()">
              Alterar e-mail
            </button>
          </div>
        </form>

        <form class="card stack" [formGroup]="formSenha" (ngSubmit)="trocarSenha()" novalidate>
          <h2 class="secao-titulo">Alterar senha</h2>
          <div class="grid grid--3">
            <app-form-field
              label="Senha atual"
              fieldId="ps-atual"
              [control]="formSenha.controls.senhaAtual"
              [obrigatorio]="true"
            >
              <input
                id="ps-atual"
                class="input"
                type="password"
                formControlName="senhaAtual"
                autocomplete="current-password"
              />
            </app-form-field>
            <app-form-field
              label="Nova senha"
              fieldId="ps-nova"
              [control]="formSenha.controls.senha"
              [obrigatorio]="true"
            >
              <input
                id="ps-nova"
                class="input"
                type="password"
                formControlName="senha"
                autocomplete="new-password"
              />
            </app-form-field>
            <app-form-field
              label="Confirmar nova senha"
              fieldId="ps-conf"
              [control]="formSenha.controls.confirmacao"
              [obrigatorio]="true"
            >
              <input
                id="ps-conf"
                class="input"
                type="password"
                formControlName="confirmacao"
                autocomplete="new-password"
              />
            </app-form-field>
          </div>
          <div>
            <button appButton type="submit" variante="secundario" [carregando]="trocandoSenha()">
              Alterar senha
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: `
    .resumo {
      display: flex;
      gap: var(--space-4);
      align-items: center;
    }
    .resumo h2 {
      margin: 0;
      color: var(--color-navy);
      font-size: var(--font-size-xl);
    }
    .resumo p {
      margin: 2px 0 var(--space-2);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-primary);
      color: var(--color-on-dark);
      font-size: var(--font-size-xl);
      font-weight: 700;
    }
    .selos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
  `,
})
export class PerfilPage {
  protected readonly auth = inject(AuthService);
  private readonly contas = inject(ContaService);
  private readonly toast = inject(NotificationToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly conta = this.auth.usuario;
  protected readonly ehAdmin = computed(() => this.auth.papelPrincipal() === 'ADMIN');
  protected readonly iniciais = computed(() =>
    this.auth
      .nomeExibicao()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join(''),
  );
  protected readonly salvando = signal(false);
  protected readonly trocandoEmail = signal(false);
  protected readonly trocandoSenha = signal(false);

  protected readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    cpf: ['', cpfValidator],
    dataNascimento: [''],
    telefone: ['', telefoneValidator],
    enderecoContato: [''],
    disponivel: [true],
  });
  protected readonly formEmail = this.fb.group({
    novoEmail: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    senhaAtual: ['', Validators.required],
  });
  protected readonly formSenha = this.fb.group(
    {
      senhaAtual: ['', Validators.required],
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
    },
    { validators: confirmarSenhaValidator() },
  );

  constructor() {
    this.preencher();
  }

  private preencher(): void {
    const c = this.conta();
    if (!c) {
      return;
    }
    this.form.reset({
      nome: c.cliente?.nome ?? c.proprietario?.nomeRazao ?? c.corretor?.nome ?? c.nome ?? '',
      cpf: c.cliente?.cpf ?? '',
      dataNascimento: c.cliente?.dataNascimento ?? '',
      telefone: c.cliente?.telefone ?? c.proprietario?.telefone ?? c.corretor?.telefone ?? '',
      enderecoContato: c.proprietario?.enderecoContato ?? '',
      disponivel: c.corretor?.disponivel ?? true,
    });
    if (c.cliente?.cpf) {
      this.form.controls.cpf.disable();
    }
  }

  protected salvar(): void {
    const c = this.conta();
    if (!c || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const telefone = v.telefone ? somenteDigitos(v.telefone) : undefined;
    const req: EditarContaRequest = { nome: v.nome.trim() };
    if (c.cliente) {
      req.cliente = {
        nome: v.nome.trim(),
        cpf: v.cpf ? somenteDigitos(v.cpf) : undefined,
        telefone,
        dataNascimento: v.dataNascimento || undefined,
      };
    }
    if (c.proprietario) {
      req.proprietario = {
        nomeRazao: v.nome.trim(),
        telefone,
        enderecoContato: v.enderecoContato || undefined,
      };
    }
    if (c.corretor) {
      req.corretor = { telefone, disponivel: v.disponivel };
    }
    this.salvando.set(true);
    this.contas.editar(req).subscribe({
      next: (conta) => {
        this.salvando.set(false);
        this.auth.atualizarConta(conta);
        this.preencher();
        this.toast.sucesso('Dados atualizados.');
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        if (!aplicarErrosDeCampo(this.form, e)) {
          this.toast.erro(mensagemDeErro(e));
        }
      },
    });
  }

  protected trocarEmail(): void {
    if (this.formEmail.invalid) {
      this.formEmail.markAllAsTouched();
      return;
    }
    const v = this.formEmail.getRawValue();
    this.trocandoEmail.set(true);
    this.contas.trocarEmail({ novoEmail: v.novoEmail.trim(), senhaAtual: v.senhaAtual }).subscribe({
      next: (conta) => {
        this.trocandoEmail.set(false);
        this.auth.atualizarConta(conta);
        this.formEmail.reset();
        this.toast.sucesso('E-mail alterado. Use o novo e-mail no próximo login.');
      },
      error: (e: unknown) => {
        this.trocandoEmail.set(false);
        if (!aplicarErrosDeCampo(this.formEmail, e)) {
          this.toast.erro(mensagemDeErro(e));
        }
      },
    });
  }

  protected trocarSenha(): void {
    if (this.formSenha.invalid) {
      this.formSenha.markAllAsTouched();
      return;
    }
    const v = this.formSenha.getRawValue();
    this.trocandoSenha.set(true);
    this.contas.trocarSenha({ senhaAtual: v.senhaAtual, novaSenha: v.senha }).subscribe({
      next: () => {
        this.trocandoSenha.set(false);
        this.formSenha.reset();
        this.toast.sucesso('Senha alterada.');
      },
      error: (e: unknown) => {
        this.trocandoSenha.set(false);
        this.toast.erro(mensagemDeErro(e));
      },
    });
  }
}
