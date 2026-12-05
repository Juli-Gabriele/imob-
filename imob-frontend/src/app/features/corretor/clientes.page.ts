import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, UserPlus } from 'lucide-angular';

import { aplicarErrosDeCampo, mensagemDeErro } from '../../core/http/erros';
import { CorretorService } from '../../core/services/gestao.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import {
  CelulaDirective,
  ColunaTabela,
  DataTableComponent,
} from '../../shared/components/data-table/data-table.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ClienteAtendido } from '../../shared/models';
import { somenteDigitos } from '../../shared/validators/documentos';
import { cpfValidator, telefoneValidator } from '../../shared/validators/validators';
import { carga } from '../../shared/utils/carga';

@Component({
  selector: 'app-clientes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Clientes"
        subtitulo="Clientes que você atende, por conversa, visita, proposta ou cadastro."
      >
        <button appButton type="button" (click)="abrirNovo()">
          <lucide-icon [img]="iconeNovo" [size]="18" aria-hidden="true" /> Cadastrar cliente
        </button>
      </app-page-header>

      <div class="filtros-barra">
        <label class="sr-only" for="cl-busca">Buscar cliente</label>
        <input
          id="cl-busca"
          class="input busca"
          type="search"
          placeholder="Buscar por nome ou e-mail"
          [value]="busca()"
          (input)="busca.set($any($event.target).value)"
        />
      </div>

      <app-data-table
        [colunas]="colunas"
        [linhas]="filtrados()"
        legenda="Clientes"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhum cliente"
        mensagemVazio="Clientes que falarem com você ou forem cadastrados aparecem aqui."
        [rastrear]="rastrear"
      >
        <ng-template appCelula="nome" let-c>
          <a class="link" [routerLink]="['/corretor/clientes', c.id]">{{ c.nome }}</a>
          <span class="sub">{{ c.email }}</span>
        </ng-template>
        <ng-template appCelula="conta" let-c>
          <app-status-badge [status]="c.contaAtiva ? 'ATIVA' : 'PENDENTE_ATIVACAO'" />
        </ng-template>
        <ng-template appCelula="acoes" let-c>
          <div class="acoes-linha">
            <a
              appButton
              tamanho="sm"
              variante="contorno"
              [routerLink]="['/corretor/clientes', c.id]"
              >Abrir ficha</a
            >
          </div>
        </ng-template>
      </app-data-table>
    </div>

    <app-modal titulo="Cadastrar cliente" [(aberto)]="novoAberto">
      <form id="form-lead" class="stack" [formGroup]="form" (ngSubmit)="cadastrar()" novalidate>
        <p class="alerta-info">O cliente recebe um e-mail para ativar a conta e definir a senha.</p>
        <div class="grid grid--2">
          <app-form-field
            label="Nome"
            fieldId="ld-nome"
            [control]="form.controls.nome"
            [obrigatorio]="true"
          >
            <input id="ld-nome" class="input" formControlName="nome" />
          </app-form-field>
          <app-form-field
            label="E-mail"
            fieldId="ld-email"
            [control]="form.controls.email"
            [obrigatorio]="true"
          >
            <input id="ld-email" class="input" type="email" formControlName="email" />
          </app-form-field>
          <app-form-field label="CPF" fieldId="ld-cpf" [control]="form.controls.cpf">
            <input id="ld-cpf" class="input" formControlName="cpf" inputmode="numeric" />
          </app-form-field>
          <app-form-field label="Telefone" fieldId="ld-tel" [control]="form.controls.telefone">
            <input id="ld-tel" class="input" type="tel" formControlName="telefone" />
          </app-form-field>
        </div>
        <app-form-field label="Observações" fieldId="ld-obs">
          <textarea
            id="ld-obs"
            class="textarea"
            rows="3"
            formControlName="observacoes"
            placeholder="O que o cliente procura?"
          ></textarea>
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="novoAberto.set(false)">
          Cancelar
        </button>
        <button appButton type="submit" form="form-lead" [carregando]="salvando()">
          Cadastrar
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .busca {
      max-width: 360px;
    }
  `,
})
export class ClientesPage {
  private readonly corretor = inject(CorretorService);
  private readonly toast = inject(NotificationToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly iconeNovo = UserPlus;
  protected readonly lista = carga(() => this.corretor.clientes({ size: 100 }));
  protected readonly busca = signal('');
  protected readonly filtrados = computed(() => {
    const q = this.busca().trim().toLowerCase();
    const todos = this.lista.valor()?.content ?? [];
    return q
      ? todos.filter((c) => c.nome.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      : todos;
  });
  protected readonly colunas: ColunaTabela<ClienteAtendido>[] = [
    { chave: 'nome', titulo: 'Cliente' },
    {
      chave: 'telefone',
      titulo: 'Telefone',
      valor: (c) => c.telefone ?? '—',
      ocultarNoCelular: true,
    },
    { chave: 'conta', titulo: 'Conta' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ];
  protected readonly rastrear = (c: ClienteAtendido) => c.id;

  protected readonly novoAberto = signal(false);
  protected readonly salvando = signal(false);
  protected readonly form = this.fb.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    cpf: ['', cpfValidator],
    telefone: ['', telefoneValidator],
    observacoes: [''],
  });

  protected abrirNovo(): void {
    this.form.reset();
    this.novoAberto.set(true);
  }

  protected cadastrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.salvando.set(true);
    this.corretor
      .cadastrarLead({
        nome: v.nome.trim(),
        email: v.email.trim(),
        cpf: v.cpf ? somenteDigitos(v.cpf) : undefined,
        telefone: v.telefone ? somenteDigitos(v.telefone) : undefined,
        observacoes: v.observacoes || undefined,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.novoAberto.set(false);
          this.toast.sucesso('Cliente cadastrado. Ele vai receber o convite por e-mail.');
          this.lista.recarregar();
        },
        error: (e: unknown) => {
          this.salvando.set(false);
          if (!aplicarErrosDeCampo(this.form, e)) {
            this.toast.erro(mensagemDeErro(e));
          }
        },
      });
  }
}
