import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, UserPlus } from 'lucide-angular';
import { Observable, debounceTime, of } from 'rxjs';

import { aplicarErrosDeCampo, mensagemDeErro } from '../../core/http/erros';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { AdminService } from '../../core/services/gestao.service';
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
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { Conta, Papel, StatusConta, UsuarioResumo } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { somenteDigitos } from '../../shared/validators/documentos';
import {
  cpfValidator,
  senhaForteValidator,
  telefoneValidator,
} from '../../shared/validators/validators';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
];

@Component({
  selector: 'app-usuarios-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    LucideAngularModule,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    PaginationComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Usuários"
        subtitulo="Clientes e proprietários se cadastram sozinhos; corretores são cadastrados aqui."
      >
        <button appButton type="button" (click)="abrirNovo()">
          <lucide-icon [img]="iconeNovo" [size]="18" aria-hidden="true" /> Cadastrar corretor
        </button>
      </app-page-header>

      <form class="filtros-barra" [formGroup]="filtros">
        <label class="sr-only" for="us-busca">Buscar</label>
        <input
          id="us-busca"
          class="input busca"
          type="search"
          formControlName="email"
          placeholder="Buscar por nome ou e-mail"
        />
        <label class="sr-only" for="us-papel">Perfil</label>
        <select id="us-papel" class="native-select curto" formControlName="papel">
          <option value="">Todos os perfis</option>
          <option value="CLIENTE">Clientes</option>
          <option value="PROPRIETARIO">Proprietários</option>
          <option value="CORRETOR">Corretores</option>
          <option value="ADMIN">Administradores</option>
        </select>
        <label class="sr-only" for="us-status">Situação</label>
        <select id="us-status" class="native-select curto" formControlName="status">
          <option value="">Todas as situações</option>
          <option value="ATIVA">Ativas</option>
          <option value="PENDENTE_ATIVACAO">Pendentes de ativação</option>
          <option value="INATIVA">Inativas</option>
          <option value="BLOQUEADA">Bloqueadas</option>
        </select>
      </form>

      <app-data-table
        [colunas]="colunas"
        [linhas]="lista.valor()?.content ?? []"
        legenda="Usuários"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhum usuário encontrado"
        [rastrear]="rastrear"
      >
        <ng-template appCelula="nome" let-u>
          <strong>{{ u.nome ?? '—' }}</strong>
          <span class="sub">{{ u.email }}</span>
        </ng-template>
        <ng-template appCelula="papeis" let-u>
          <div class="selos">
            @for (p of u.papeis; track p) {
              <app-status-badge [status]="p" />
            }
          </div>
        </ng-template>
        <ng-template appCelula="status" let-u><app-status-badge [status]="u.status" /></ng-template>
        <ng-template appCelula="acoes" let-u>
          <div class="acoes-linha">
            <button
              appButton
              type="button"
              tamanho="sm"
              variante="contorno"
              (click)="abrirDetalhe(u)"
            >
              Detalhes
            </button>
            @if (u.status === 'ATIVA') {
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="perigo"
                (click)="mudarStatus(u, 'BLOQUEADA')"
              >
                Bloquear
              </button>
            } @else if (u.status === 'BLOQUEADA' || u.status === 'INATIVA') {
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="secundario"
                (click)="mudarStatus(u, 'ATIVA')"
              >
                Reativar
              </button>
            }
          </div>
        </ng-template>
      </app-data-table>
      @if (lista.valor(); as p) {
        <app-pagination
          [page]="p.page"
          [totalPages]="p.totalPages"
          [totalElements]="p.totalElements"
          [size]="p.size"
          (pageChange)="pagina.set($event)"
        />
      }
    </div>

    <app-modal titulo="Detalhes do usuário" tamanho="lg" [(aberto)]="detalheAberto">
      @if (detalhe.carregando()) {
        <app-skeleton variante="texto" [linhas]="5" />
      } @else if (detalhe.valor(); as c) {
        <div class="stack">
          <dl class="dl-grid">
            <div>
              <dt>Nome</dt>
              <dd>{{ c.nome ?? '—' }}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{{ c.email }}</dd>
            </div>
            <div>
              <dt>Situação</dt>
              <dd><app-status-badge [status]="c.status" /></dd>
            </div>
            <div>
              <dt>Criado em</dt>
              <dd>{{ c.criadoEm | dataHora: 'data' }}</dd>
            </div>
            @if (c.cliente) {
              <div>
                <dt>Telefone</dt>
                <dd>{{ c.cliente.telefone ?? '—' }}</dd>
              </div>
            }
            @if (c.corretor) {
              <div>
                <dt>CRECI</dt>
                <dd>{{ c.corretor.creci }}/{{ c.corretor.creciUf }}</dd>
              </div>
              <div>
                <dt>Disponível</dt>
                <dd>{{ c.corretor.disponivel ? 'Sim' : 'Não' }}</dd>
              </div>
            }
            @if (c.proprietario) {
              <div>
                <dt>Tipo de pessoa</dt>
                <dd>{{ c.proprietario.tipoPessoa === 'PJ' ? 'Jurídica' : 'Física' }}</dd>
              </div>
              <div>
                <dt>Verificação</dt>
                <dd><app-status-badge [status]="c.proprietario.verificacao" /></dd>
              </div>
            }
          </dl>
          @if (c.proprietario) {
            <div class="alerta-info verificacao">
              <span>Imóveis só são aprovados quando o proprietário está verificado.</span>
              @if (c.proprietario.verificacao === 'VERIFICADO') {
                <button
                  appButton
                  type="button"
                  tamanho="sm"
                  variante="contorno"
                  (click)="verificar(c, false)"
                >
                  Remover verificação
                </button>
              } @else {
                <button appButton type="button" tamanho="sm" (click)="verificar(c, true)">
                  Marcar como verificado
                </button>
              }
            </div>
          }
        </div>
      }
    </app-modal>

    <app-modal titulo="Cadastrar corretor" tamanho="lg" [(aberto)]="novoAberto">
      <form id="form-usuario" class="stack" [formGroup]="form" (ngSubmit)="criar()" novalidate>
        <p class="alerta-info">
          O corretor entra com este e-mail e a senha provisória, e pode trocá-la em “Meu perfil”.
        </p>
        <div class="grid grid--2">
          <app-form-field
            label="Nome"
            fieldId="nu-nome"
            [control]="form.controls.nome"
            [obrigatorio]="true"
          >
            <input id="nu-nome" class="input" formControlName="nome" />
          </app-form-field>
          <app-form-field
            label="E-mail"
            fieldId="nu-email"
            [control]="form.controls.email"
            [obrigatorio]="true"
          >
            <input id="nu-email" class="input" type="email" formControlName="email" />
          </app-form-field>
          <app-form-field
            label="Senha provisória"
            fieldId="nu-senha"
            [control]="form.controls.senha"
            [obrigatorio]="true"
          >
            <input
              id="nu-senha"
              class="input"
              type="password"
              formControlName="senha"
              autocomplete="new-password"
            />
          </app-form-field>
          @if (papelNovo() === 'CORRETOR') {
            <app-form-field
              label="CPF"
              fieldId="nu-cpf"
              [control]="form.controls.cpf"
              [obrigatorio]="true"
            >
              <input id="nu-cpf" class="input" formControlName="cpf" inputmode="numeric" />
            </app-form-field>
            <app-form-field label="Telefone" fieldId="nu-tel" [control]="form.controls.telefone">
              <input id="nu-tel" class="input" type="tel" formControlName="telefone" />
            </app-form-field>
            <div class="creci">
              <app-form-field
                label="CRECI"
                fieldId="nu-creci"
                [control]="form.controls.creci"
                [obrigatorio]="true"
              >
                <input id="nu-creci" class="input" formControlName="creci" />
              </app-form-field>
              <app-form-field label="UF" fieldId="nu-uf">
                <select id="nu-uf" class="native-select" formControlName="creciUf">
                  @for (uf of ufs; track uf) {
                    <option [value]="uf">{{ uf }}</option>
                  }
                </select>
              </app-form-field>
            </div>
          }
        </div>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="novoAberto.set(false)">
          Cancelar
        </button>
        <button appButton type="submit" form="form-usuario" [carregando]="salvando()">
          Criar conta
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .busca {
      max-width: 320px;
    }
    .curto {
      width: auto;
      min-width: 190px;
    }
    .selos {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .verificacao {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      align-items: center;
      justify-content: space-between;
    }
    .opcoes {
      display: flex;
      gap: var(--space-5);
    }
    .creci {
      display: grid;
      grid-template-columns: 1fr 90px;
      gap: var(--space-3);
    }
  `,
})
export class UsuariosPage {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly iconeNovo = UserPlus;
  protected readonly ufs = UFS;
  protected readonly filtros = this.fb.group({ email: [''], papel: [''], status: [''] });
  private readonly valoresFiltro = toSignal(this.filtros.valueChanges.pipe(debounceTime(300)), {
    initialValue: this.filtros.getRawValue(),
  });
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (p) =>
      this.admin.usuarios({
        email: p.f.email || undefined,
        papel: (p.f.papel || undefined) as Papel | undefined,
        status: (p.f.status || undefined) as StatusConta | undefined,
        page: p.page,
      }),
    () => ({ f: this.valoresFiltro(), page: this.pagina() }),
  );
  protected readonly colunas: ColunaTabela<UsuarioResumo>[] = [
    { chave: 'nome', titulo: 'Usuário' },
    { chave: 'papeis', titulo: 'Perfil' },
    { chave: 'cpf', titulo: 'CPF', valor: (u) => u.cpfMascarado ?? '—', ocultarNoCelular: true },
    { chave: 'status', titulo: 'Situação' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ];
  protected readonly rastrear = (u: UsuarioResumo) => u.id;

  protected readonly detalheAberto = signal(false);
  private readonly detalheId = signal<number | null>(null);
  protected readonly detalhe = carga<Conta | undefined, number | null>(
    (id) => (id ? this.admin.usuario(id) : of(undefined)),
    () => this.detalheId(),
  );

  protected readonly novoAberto = signal(false);
  protected readonly salvando = signal(false);
  protected readonly form = this.fb.group({
    papel: this.fb.control<'CORRETOR' | 'ADMIN'>('CORRETOR'),
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, senhaForteValidator]],
    cpf: ['', cpfValidator],
    telefone: ['', telefoneValidator],
    creci: [''],
    creciUf: ['SP'],
  });
  protected readonly papelNovo = toSignal(this.form.controls.papel.valueChanges, {
    initialValue: 'CORRETOR' as const,
  });

  constructor() {
    this.filtros.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.pagina.set(0));
  }

  protected abrirDetalhe(u: UsuarioResumo): void {
    this.detalheId.set(u.id);
    this.detalhe.recarregar();
    this.detalheAberto.set(true);
  }

  private executar(acao: Observable<unknown>, mensagem: string, depois?: () => void): void {
    executarAcao(acao, this.toast, mensagem, {
      aoConcluir: () => {
        this.lista.recarregar();
        depois?.();
      },
    });
  }

  protected async mudarStatus(u: UsuarioResumo, status: StatusConta): Promise<void> {
    const bloquear = status === 'BLOQUEADA';
    const r = await this.confirmacao.abrir({
      titulo: bloquear ? 'Bloquear conta' : 'Reativar conta',
      mensagem: bloquear
        ? `${u.email} não conseguirá mais entrar na plataforma.`
        : `${u.email} volta a ter acesso.`,
      textoConfirmar: bloquear ? 'Bloquear' : 'Reativar',
      perigo: bloquear,
      pedirJustificativa: bloquear,
      rotuloJustificativa: 'Motivo (fica na auditoria)',
    });
    if (r.confirmado) {
      this.executar(
        this.admin.mudarStatus(u.id, { status, motivo: r.justificativa }),
        bloquear ? 'Conta bloqueada.' : 'Conta reativada.',
      );
    }
  }

  protected verificar(c: Conta, verificado: boolean): void {
    this.executar(
      this.admin.verificarProprietario(c.id, verificado ? 'VERIFICADO' : 'NAO_VERIFICADO'),
      verificado ? 'Proprietário verificado.' : 'Verificação removida.',
      () => this.detalhe.recarregar(),
    );
  }

  protected abrirNovo(): void {
    this.form.reset({ papel: 'CORRETOR', creciUf: 'SP' });
    this.novoAberto.set(true);
  }

  protected criar(): void {
    const v = this.form.getRawValue();
    // Limpa a marcação de obrigatório de uma tentativa anterior (ex.: trocou de corretor para admin).
    this.form.controls.cpf.updateValueAndValidity();
    this.form.controls.creci.updateValueAndValidity();
    if (v.papel === 'CORRETOR') {
      if (!v.cpf) {
        this.form.controls.cpf.setErrors({ required: true });
      }
      if (!v.creci) {
        this.form.controls.creci.setErrors({ required: true });
      }
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.admin
      .criarUsuario({
        papel: v.papel,
        email: v.email.trim(),
        senha: v.senha,
        nome: v.nome.trim(),
        corretor:
          v.papel === 'CORRETOR'
            ? {
                nome: v.nome.trim(),
                cpf: somenteDigitos(v.cpf),
                telefone: v.telefone ? somenteDigitos(v.telefone) : undefined,
                creci: v.creci.trim(),
                creciUf: v.creciUf,
              }
            : undefined,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.novoAberto.set(false);
          this.toast.sucesso('Conta criada.');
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
