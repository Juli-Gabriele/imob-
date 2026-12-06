import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, BadgeCheck, Building2, LucideAngularModule, Search } from 'lucide-angular';

import { AuthService } from '../../core/auth/auth.service';
import { aplicarErrosDeCampo, mensagemDeErro } from '../../core/http/erros';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { RegistroRequest, TipoPessoa, UFS } from '../../shared/models';
import { somenteDigitos } from '../../shared/validators/documentos';
import {
  cnpjValidator,
  confirmarSenhaValidator,
  cpfValidator,
  senhaForteValidator,
  telefoneValidator,
} from '../../shared/validators/validators';

type TipoCadastro = 'cliente' | 'proprietario' | 'corretor';

@Component({
  selector: 'app-cadastro-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    FormFieldComponent,
  ],
  template: `
    <div class="auth-pagina">
      @switch (perfil()) {
        @case (null) {
          <div class="auth-card auth-card--largo">
            <h1>Criar conta</h1>
            <p class="subtitulo">Como você quer usar a Imob+?</p>
            <div class="perfis">
              @for (p of perfis; track p.tipo) {
                <a class="perfil" [routerLink]="['/cadastro', p.tipo]">
                  <span class="icone"
                    ><lucide-icon [img]="p.icone" [size]="26" aria-hidden="true"
                  /></span>
                  <strong>{{ p.titulo }}</strong>
                  <span class="muted">{{ p.texto }}</span>
                </a>
              }
            </div>
            <p class="auth-rodape">Já tem conta? <a class="link" routerLink="/login">Entrar</a></p>
          </div>
        }
        @default {
          <ng-container *ngTemplateOutlet="formulario" />
        }
      }
    </div>

    <ng-template #formulario>
      <div class="auth-card auth-card--largo">
        <a class="voltar link" routerLink="/cadastro"
          ><lucide-icon [img]="i.ArrowLeft" [size]="16" aria-hidden="true" /> Trocar perfil</a
        >
        <h1>{{ textos[perfil()!].titulo }}</h1>
        <p class="subtitulo">{{ textos[perfil()!].subtitulo }}</p>

        <form class="stack" [formGroup]="form" (ngSubmit)="cadastrar()" novalidate>
          @if (erro()) {
            <p class="alerta-erro" role="alert">{{ erro() }}</p>
          }
          @if (perfil() === 'proprietario') {
            <fieldset class="tipo-pessoa">
              <legend>Tipo de pessoa</legend>
              <label class="checkbox"
                ><input type="radio" formControlName="tipoPessoa" value="PF" /> Pessoa física</label
              >
              <label class="checkbox"
                ><input type="radio" formControlName="tipoPessoa" value="PJ" /> Pessoa
                jurídica</label
              >
            </fieldset>
          }
          <div class="grid grid--2">
            <app-form-field
              [label]="pj() ? 'Razão social' : 'Nome completo'"
              fieldId="cad-nome"
              [control]="form.controls.nome"
              [obrigatorio]="true"
            >
              <input id="cad-nome" class="input" formControlName="nome" autocomplete="name" />
            </app-form-field>
            @if (pj()) {
              <app-form-field
                label="CNPJ"
                fieldId="cad-cnpj"
                [control]="form.controls.cnpj"
                [obrigatorio]="true"
              >
                <input
                  id="cad-cnpj"
                  class="input"
                  formControlName="cnpj"
                  inputmode="numeric"
                  placeholder="00.000.000/0000-00"
                />
              </app-form-field>
            } @else {
              <app-form-field
                label="CPF"
                fieldId="cad-cpf"
                [control]="form.controls.cpf"
                [obrigatorio]="perfil() !== 'cliente'"
                [hint]="
                  perfil() === 'cliente' ? 'Opcional agora; obrigatório para enviar propostas.' : ''
                "
              >
                <input
                  id="cad-cpf"
                  class="input"
                  formControlName="cpf"
                  inputmode="numeric"
                  placeholder="000.000.000-00"
                />
              </app-form-field>
            }
            @if (perfil() === 'corretor') {
              <div class="creci">
                <app-form-field
                  label="CRECI"
                  fieldId="cad-creci"
                  [control]="form.controls.creci"
                  [obrigatorio]="true"
                >
                  <input id="cad-creci" class="input" formControlName="creci" />
                </app-form-field>
                <app-form-field label="UF" fieldId="cad-uf">
                  <select id="cad-uf" class="native-select" formControlName="creciUf">
                    @for (uf of ufs; track uf) {
                      <option [value]="uf">{{ uf }}</option>
                    }
                  </select>
                </app-form-field>
              </div>
            }
            <app-form-field
              label="E-mail"
              fieldId="cad-email"
              [control]="form.controls.email"
              [obrigatorio]="true"
            >
              <input
                id="cad-email"
                class="input"
                type="email"
                formControlName="email"
                autocomplete="email"
              />
            </app-form-field>
            <app-form-field label="Telefone" fieldId="cad-tel" [control]="form.controls.telefone">
              <input
                id="cad-tel"
                class="input"
                type="tel"
                formControlName="telefone"
                autocomplete="tel"
                placeholder="(11) 99999-9999"
              />
            </app-form-field>
            <app-form-field
              label="Senha"
              fieldId="cad-senha"
              [control]="form.controls.senha"
              [obrigatorio]="true"
              hint="Mínimo de 8 caracteres, com letra e número."
            >
              <input
                id="cad-senha"
                class="input"
                type="password"
                formControlName="senha"
                autocomplete="new-password"
              />
            </app-form-field>
            <app-form-field
              label="Confirmar senha"
              fieldId="cad-conf"
              [control]="form.controls.confirmacao"
              [obrigatorio]="true"
            >
              <input
                id="cad-conf"
                class="input"
                type="password"
                formControlName="confirmacao"
                autocomplete="new-password"
              />
            </app-form-field>
          </div>
          <label class="checkbox">
            <input type="checkbox" formControlName="aceiteTermos" />
            Li e aceito os termos de uso e a política de privacidade.
          </label>
          @if (form.controls.aceiteTermos.touched && form.controls.aceiteTermos.invalid) {
            <p class="texto-erro">É preciso aceitar os termos para criar a conta.</p>
          }
          <button appButton type="submit" tamanho="lg" [bloco]="true" [carregando]="enviando()">
            Criar conta
          </button>
        </form>
        <p class="auth-rodape">Já tem conta? <a class="link" routerLink="/login">Entrar</a></p>
      </div>
    </ng-template>
  `,
  styles: `
    .perfis {
      display: grid;
      gap: var(--space-3);
    }
    @media (min-width: 576px) {
      .perfis {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    .creci {
      display: grid;
      grid-template-columns: 1fr 90px;
      gap: var(--space-3);
    }
    .perfil {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding: var(--space-4);
      border: 2px solid var(--color-border);
      border-radius: var(--radius-card);
      color: inherit;
      text-decoration: none;
      transition:
        border-color var(--transition),
        transform var(--transition);
    }
    .perfil:hover {
      border-color: var(--color-primary);
      transform: translateY(-2px);
    }
    .perfil strong {
      color: var(--color-navy);
    }
    .perfil .muted {
      font-size: var(--font-size-sm);
    }
    .icone {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-field);
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    .voltar {
      display: inline-flex;
      gap: var(--space-1);
      align-items: center;
      margin-bottom: var(--space-3);
      font-size: var(--font-size-sm);
    }
    .tipo-pessoa {
      display: flex;
      gap: var(--space-4);
      margin: 0;
      padding: 0;
      border: none;
    }
    .texto-erro {
      margin: calc(-1 * var(--space-2)) 0 0;
      color: var(--color-danger);
      font-size: var(--font-size-xs);
      font-weight: 500;
    }
  `,
})
export class CadastroPage {
  readonly tipo = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly i = { ArrowLeft };
  protected readonly ufs = UFS;
  protected readonly textos: Record<TipoCadastro, { titulo: string; subtitulo: string }> = {
    cliente: {
      titulo: 'Cadastro de cliente',
      subtitulo: 'Salve favoritos, receba recomendações, agende visitas e envie propostas.',
    },
    proprietario: {
      titulo: 'Cadastro de proprietário',
      subtitulo: 'Anuncie seus imóveis e acompanhe visitas, propostas e negociações.',
    },
    corretor: {
      titulo: 'Cadastro de corretor',
      subtitulo: 'Atenda clientes, acompanhe imóveis e conduza negociações.',
    },
  };
  protected readonly perfis = [
    {
      tipo: 'cliente',
      icone: Search,
      titulo: 'Quero comprar ou alugar',
      texto: 'Busque imóveis, receba recomendações e envie propostas.',
    },
    {
      tipo: 'proprietario',
      icone: Building2,
      titulo: 'Quero anunciar',
      texto: 'Publique imóveis para venda ou aluguel e acompanhe tudo.',
    },
    {
      tipo: 'corretor',
      icone: BadgeCheck,
      titulo: 'Sou corretor',
      texto: 'Atenda clientes e conduza negociações com seu CRECI.',
    },
  ];
  protected readonly perfil = computed<TipoCadastro | null>(() => {
    const t = this.tipo();
    return t === 'cliente' || t === 'proprietario' || t === 'corretor' ? t : null;
  });
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');
  protected readonly pj = computed(
    () => this.perfil() === 'proprietario' && this.tipoPessoa() === 'PJ',
  );

  protected readonly form = this.fb.group(
    {
      tipoPessoa: this.fb.control<TipoPessoa>('PF'),
      nome: ['', [Validators.required, Validators.maxLength(150)]],
      cpf: ['', cpfValidator],
      cnpj: ['', cnpjValidator],
      email: ['', [Validators.required, Validators.email]],
      telefone: ['', telefoneValidator],
      creci: ['', Validators.maxLength(20)],
      creciUf: ['SP'],
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
      aceiteTermos: [false, Validators.requiredTrue],
    },
    { validators: confirmarSenhaValidator() },
  );
  private readonly tipoPessoa = toSignal(this.form.controls.tipoPessoa.valueChanges, {
    initialValue: 'PF' as TipoPessoa,
  });

  protected cadastrar(): void {
    const perfil = this.perfil();
    const v = this.form.getRawValue();
    // Limpa a marcação de obrigatório de uma tentativa anterior (ex.: trocou PF por PJ).
    this.form.controls.cpf.updateValueAndValidity();
    this.form.controls.cnpj.updateValueAndValidity();
    this.form.controls.creci.updateValueAndValidity();
    if (perfil !== 'cliente' && !this.pj() && !v.cpf) {
      this.form.controls.cpf.setErrors({ required: true });
    }
    if (this.pj() && !v.cnpj) {
      this.form.controls.cnpj.setErrors({ required: true });
    }
    if (perfil === 'corretor' && !v.creci.trim()) {
      this.form.controls.creci.setErrors({ required: true });
    }
    if (this.form.invalid || !perfil) {
      this.form.markAllAsTouched();
      return;
    }
    const telefone = v.telefone ? somenteDigitos(v.telefone) : undefined;
    const conta = { email: v.email.trim(), senha: v.senha, aceiteTermos: v.aceiteTermos };
    const req: RegistroRequest =
      perfil === 'cliente'
        ? {
            ...conta,
            papel: 'CLIENTE',
            cliente: {
              nome: v.nome.trim(),
              cpf: v.cpf ? somenteDigitos(v.cpf) : undefined,
              telefone,
            },
          }
        : perfil === 'corretor'
          ? {
              ...conta,
              papel: 'CORRETOR',
              corretor: {
                nome: v.nome.trim(),
                cpf: somenteDigitos(v.cpf),
                telefone,
                creci: v.creci.trim(),
                creciUf: v.creciUf,
              },
            }
          : {
              ...conta,
              papel: 'PROPRIETARIO',
              proprietario: {
                tipoPessoa: v.tipoPessoa,
                nomeRazao: v.nome.trim(),
                cpf: this.pj() ? undefined : somenteDigitos(v.cpf),
                cnpj: this.pj() ? somenteDigitos(v.cnpj) : undefined,
                telefone,
              },
            };
    this.enviando.set(true);
    this.erro.set('');
    this.auth.registrar(req).subscribe({
      next: () => {
        this.enviando.set(false);
        this.toast.sucesso('Conta criada! Bem-vindo(a) à Imob+.');
        void this.router.navigateByUrl(this.auth.painelUrl());
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        const marcou = aplicarErrosDeCampo(this.form, e, {
          nomeRazao: 'nome',
          'cliente.nome': 'nome',
        });
        this.erro.set(marcou ? 'Corrija os campos destacados.' : mensagemDeErro(e));
      },
    });
  }
}
