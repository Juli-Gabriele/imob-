import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { VisitaService } from '../../core/services/negocio.service';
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
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { StatusVisita, Visita } from '../../shared/models';
import { DataHoraPipe } from '../../shared/pipes/data-hora.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';

type Aba = 'pendentes' | 'confirmadas' | 'historico' | 'todas';
const ATIVAS: StatusVisita[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDAMENTO_SOLICITADO'];

@Component({
  selector: 'app-visitas-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    CelulaDirective,
    DataTableComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    PaginationComponent,
    StatusBadgeComponent,
    DataHoraPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header [titulo]="titulo()" [subtitulo]="subtitulo()" />

      <div class="abas" role="group" aria-label="Filtrar visitas">
        @for (a of abas; track a.valor) {
          <button type="button" [attr.aria-pressed]="aba() === a.valor" (click)="aba.set(a.valor)">
            {{ a.label }}
          </button>
        }
      </div>

      <app-data-table
        [colunas]="colunas()"
        [linhas]="linhas()"
        legenda="Visitas"
        [carregando]="lista.carregando()"
        [erro]="lista.erro()"
        tituloVazio="Nenhuma visita aqui"
        [mensagemVazio]="
          ehCliente()
            ? 'Abra um imóvel e clique em “Agendar visita”.'
            : 'Novas solicitações aparecem nesta lista.'
        "
        [rastrear]="rastrear"
      >
        <ng-template appCelula="imovel" let-v>
          <a class="link" [routerLink]="['/imoveis', v.imovelId]">{{ v.imovelTitulo }}</a>
          <span class="sub">{{ v.finalidade === 'VENDA' ? 'Compra' : 'Aluguel' }}</span>
        </ng-template>
        <ng-template appCelula="quando" let-v>
          <strong>{{ v.inicioConfirmado ?? v.inicioSolicitado | dataHora: 'dataHora' }}</strong>
          @if (v.status === 'REAGENDAMENTO_SOLICITADO') {
            <span class="sub"
              >Novo horário proposto{{ v.reagendamentoPor === meuId() ? ' por você' : '' }}</span
            >
          }
        </ng-template>
        <ng-template appCelula="status" let-v>
          <app-status-badge [status]="v.status" />
          @if (v.resultado) {
            <span class="sub">{{ v.resultado }}</span>
          }
          @if (v.motivoCancelamento) {
            <span class="sub">{{ v.motivoCancelamento }}</span>
          }
        </ng-template>
        <ng-template appCelula="acoes" let-v>
          <div class="acoes-linha">
            @if (podeConfirmar(v)) {
              <button appButton type="button" tamanho="sm" (click)="confirmar(v)">Confirmar</button>
            }
            @if (podeReagendar(v)) {
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="contorno"
                (click)="abrirReagendar(v)"
              >
                Reagendar
              </button>
            }
            @if (podeRegistrar(v)) {
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="secundario"
                (click)="abrirResultado(v)"
              >
                Registrar resultado
              </button>
            }
            @if (podeCancelar(v)) {
              <button
                appButton
                type="button"
                tamanho="sm"
                variante="fantasma"
                (click)="cancelar(v)"
              >
                Cancelar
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

    <app-modal titulo="Propor novo horário" tamanho="sm" [(aberto)]="reagendarAberto">
      <form id="form-reagendar" class="stack" [formGroup]="formReagendar" (ngSubmit)="reagendar()">
        <app-form-field
          label="Nova data e hora"
          fieldId="re-inicio"
          [control]="formReagendar.controls.inicio"
          [obrigatorio]="true"
          hint="Segunda a sábado, 8h às 18h, com 2 h de antecedência."
        >
          <input
            id="re-inicio"
            class="input"
            type="datetime-local"
            formControlName="inicio"
            step="1800"
          />
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="reagendarAberto.set(false)">
          Voltar
        </button>
        <button appButton type="submit" form="form-reagendar" [carregando]="salvando()">
          Enviar novo horário
        </button>
      </ng-container>
    </app-modal>

    <app-modal titulo="Resultado da visita" tamanho="sm" [(aberto)]="resultadoAberto">
      <form
        id="form-resultado"
        class="stack"
        [formGroup]="formResultado"
        (ngSubmit)="registrarResultado()"
      >
        <fieldset class="opcoes">
          <legend>A visita aconteceu?</legend>
          <label class="checkbox"
            ><input type="radio" formControlName="realizada" [value]="true" /> Sim, foi
            realizada</label
          >
          <label class="checkbox"
            ><input type="radio" formControlName="realizada" [value]="false" /> Não, o cliente não
            compareceu</label
          >
        </fieldset>
        <app-form-field
          label="Resumo"
          fieldId="res-texto"
          [control]="formResultado.controls.resultado"
          [obrigatorio]="true"
        >
          <textarea
            id="res-texto"
            class="textarea"
            rows="3"
            formControlName="resultado"
            maxlength="1000"
            placeholder="Ex.: cliente gostou, vai enviar proposta"
          ></textarea>
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="resultadoAberto.set(false)">
          Voltar
        </button>
        <button appButton type="submit" form="form-resultado" [carregando]="salvando()">
          Salvar resultado
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .opcoes {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      border: none;
    }
  `,
})
export class VisitasPage {
  private readonly auth = inject(AuthService);
  private readonly visitas = inject(VisitaService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly meuId = computed(() => this.auth.usuario()?.id);
  protected readonly papel = this.auth.papelPrincipal;
  protected readonly ehCliente = computed(() => this.papel() === 'CLIENTE');
  protected readonly titulo = computed(() =>
    this.papel() === 'CORRETOR'
      ? 'Agenda de visitas'
      : this.ehCliente()
        ? 'Minhas visitas'
        : 'Visitas',
  );
  protected readonly subtitulo = computed(() =>
    this.papel() === 'CORRETOR'
      ? 'Acompanhe as visitas dos seus imóveis e registre o resultado.'
      : this.papel() === 'PROPRIETARIO'
        ? 'Confirme as visitas aos seus imóveis ou proponha outro horário.'
        : this.ehCliente()
          ? 'Acompanhe as visitas que você solicitou.'
          : 'Todas as visitas da plataforma.',
  );

  protected readonly abas: { valor: Aba; label: string }[] = [
    { valor: 'pendentes', label: 'Aguardando confirmação' },
    { valor: 'confirmadas', label: 'Confirmadas' },
    { valor: 'historico', label: 'Histórico' },
    { valor: 'todas', label: 'Todas' },
  ];
  protected readonly aba = signal<Aba>('todas');
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (p) => this.visitas.listar({ page: p.page, size: 50 }),
    () => ({ page: this.pagina() }),
  );
  protected readonly linhas = computed(() => {
    const todas = this.lista.valor()?.content ?? [];
    switch (this.aba()) {
      case 'pendentes':
        return todas.filter(
          (v) => v.status === 'SOLICITADA' || v.status === 'REAGENDAMENTO_SOLICITADO',
        );
      case 'confirmadas':
        return todas.filter((v) => v.status === 'CONFIRMADA');
      case 'historico':
        return todas.filter((v) => !ATIVAS.includes(v.status));
      default:
        return todas;
    }
  });
  protected readonly colunas = computed<ColunaTabela<Visita>[]>(() => [
    { chave: 'imovel', titulo: 'Imóvel' },
    ...(this.ehCliente()
      ? [
          {
            chave: 'corretor',
            titulo: 'Corretor',
            valor: (v: Visita) => v.corretorNome ?? 'A definir',
            ocultarNoCelular: true,
          },
        ]
      : [{ chave: 'cliente', titulo: 'Cliente', valor: (v: Visita) => v.clienteNome }]),
    { chave: 'quando', titulo: 'Data e hora' },
    { chave: 'status', titulo: 'Situação' },
    { chave: 'acoes', titulo: 'Ações', alinhar: 'direita' },
  ]);
  protected readonly rastrear = (v: Visita) => v.id;

  protected readonly salvando = signal(false);
  protected readonly reagendarAberto = signal(false);
  protected readonly resultadoAberto = signal(false);
  private emEdicao: Visita | null = null;
  protected readonly formReagendar = this.fb.group({ inicio: ['', Validators.required] });
  protected readonly formResultado = this.fb.group({
    realizada: [true],
    resultado: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  /** Admin, o corretor da visita ou qualquer corretor quando ela ainda não tem responsável. */
  private responsavel(v: Visita): boolean {
    return (
      this.auth.tem('ADMIN') ||
      (this.auth.tem('CORRETOR') && (!v.corretorId || v.corretorId === this.meuId()))
    );
  }

  /** Quem aceita a visita é o proprietário do imóvel (a lista dele só traz visitas dos seus imóveis). */
  private proprietario(): boolean {
    return this.auth.tem('PROPRIETARIO') || this.auth.tem('ADMIN');
  }

  protected podeConfirmar(v: Visita): boolean {
    if (v.status === 'SOLICITADA') {
      return this.proprietario();
    }
    // Novo horário: confirma a outra parte (quem não pediu o reagendamento).
    return (
      v.status === 'REAGENDAMENTO_SOLICITADO' &&
      v.reagendamentoPor !== this.meuId() &&
      (v.clienteId === this.meuId() || this.proprietario())
    );
  }

  /** Cliente e proprietário podem propor outro horário. */
  protected podeReagendar(v: Visita): boolean {
    return (
      (v.status === 'SOLICITADA' || v.status === 'CONFIRMADA') &&
      (v.clienteId === this.meuId() || this.auth.tem('PROPRIETARIO'))
    );
  }

  protected podeRegistrar(v: Visita): boolean {
    return (
      v.status === 'CONFIRMADA' &&
      this.responsavel(v) &&
      new Date(v.inicioConfirmado ?? 0).getTime() < Date.now()
    );
  }

  protected podeCancelar(v: Visita): boolean {
    return ATIVAS.includes(v.status);
  }

  private executar(acao: Observable<unknown>, mensagem: string, aoConcluir?: () => void): void {
    executarAcao(acao, this.toast, mensagem, {
      salvando: this.salvando,
      aoConcluir: () => {
        aoConcluir?.();
        this.lista.recarregar();
      },
    });
  }

  protected confirmar(v: Visita): void {
    this.executar(this.visitas.confirmar(v.id), 'Visita confirmada. As partes foram avisadas.');
  }

  protected async cancelar(v: Visita): Promise<void> {
    const r = await this.confirmacao.abrir({
      titulo: 'Cancelar visita',
      mensagem: `Cancelar a visita ao imóvel "${v.imovelTitulo}"?`,
      textoConfirmar: 'Cancelar visita',
      textoCancelar: 'Voltar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Motivo do cancelamento',
    });
    if (r.confirmado) {
      this.executar(this.visitas.cancelar(v.id, r.justificativa ?? ''), 'Visita cancelada.');
    }
  }

  protected abrirReagendar(v: Visita): void {
    this.emEdicao = v;
    this.formReagendar.reset({ inicio: '' });
    this.reagendarAberto.set(true);
  }

  protected reagendar(): void {
    if (!this.emEdicao || this.formReagendar.invalid) {
      this.formReagendar.markAllAsTouched();
      return;
    }
    const inicio = new Date(this.formReagendar.getRawValue().inicio).toISOString();
    this.executar(
      this.visitas.reagendar(this.emEdicao.id, inicio),
      'Novo horário enviado para a outra parte confirmar.',
      () => this.reagendarAberto.set(false),
    );
  }

  protected abrirResultado(v: Visita): void {
    this.emEdicao = v;
    this.formResultado.reset({ realizada: true, resultado: '' });
    this.resultadoAberto.set(true);
  }

  protected registrarResultado(): void {
    if (!this.emEdicao || this.formResultado.invalid) {
      this.formResultado.markAllAsTouched();
      return;
    }
    const v = this.formResultado.getRawValue();
    this.executar(
      this.visitas.registrarResultado(this.emEdicao.id, v.realizada, v.resultado),
      'Resultado registrado.',
      () => this.resultadoAberto.set(false),
    );
  }
}
