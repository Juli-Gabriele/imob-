import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { aplicarErrosDeCampo, mensagemDeErro } from '../../core/http/erros';
import { AdminService } from '../../core/services/gestao.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ItemCatalogo } from '../../shared/models';
import { carga } from '../../shared/utils/carga';

type Colecao = 'tipos' | 'caracteristicas';

/** Itens não são excluídos: são desativados. */
@Component({
  selector: 'app-catalogo-admin-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormFieldComponent,
    ModalComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Tipos e características"
        subtitulo="Opções usadas no cadastro e na busca de imóveis. Itens inativos somem dos formulários."
      />
      <div class="grid grid--2">
        @for (c of colecoes; track c.chave) {
          <section class="card stack">
            <div class="titulo-secao">
              <h2 class="secao-titulo">{{ c.titulo }}</h2>
              <button appButton type="button" tamanho="sm" (click)="abrir(c.chave)">
                Adicionar
              </button>
            </div>
            @if (dados[c.chave].carregando()) {
              <app-skeleton variante="texto" [linhas]="5" />
            } @else {
              <ul class="lista">
                @for (item of dados[c.chave].valor(); track item.id) {
                  <li>
                    <span [class.inativo]="!item.ativo">{{ item.nome }}</span>
                    <app-status-badge
                      [status]="item.ativo ? 'ATIVA' : 'INATIVA'"
                      [texto]="item.ativo ? 'Ativo' : 'Inativo'"
                    />
                    <div class="acoes-linha">
                      <button
                        appButton
                        type="button"
                        tamanho="sm"
                        variante="fantasma"
                        (click)="abrir(c.chave, item)"
                      >
                        Renomear
                      </button>
                      <button
                        appButton
                        type="button"
                        tamanho="sm"
                        variante="contorno"
                        (click)="alternar(c.chave, item)"
                      >
                        {{ item.ativo ? 'Desativar' : 'Ativar' }}
                      </button>
                    </div>
                  </li>
                }
              </ul>
            }
          </section>
        }
      </div>
    </div>

    <app-modal
      [titulo]="
        (editando()?.id ? 'Renomear ' : 'Adicionar ') +
        (colecao() === 'tipos' ? 'tipo' : 'característica')
      "
      tamanho="sm"
      [(aberto)]="aberto"
    >
      <form id="form-item" class="stack" [formGroup]="form" (ngSubmit)="salvar()">
        <app-form-field
          label="Nome"
          fieldId="cat-nome"
          [control]="form.controls.nome"
          [obrigatorio]="true"
        >
          <input id="cat-nome" class="input" formControlName="nome" maxlength="80" />
        </app-form-field>
      </form>
      <ng-container modal-rodape>
        <button appButton type="button" variante="fantasma" (click)="aberto.set(false)">
          Cancelar
        </button>
        <button appButton type="submit" form="form-item" [carregando]="salvando()">Salvar</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .titulo-secao {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .lista {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista li {
      display: grid;
      grid-template-columns: 1fr auto auto;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--color-border);
    }
    .lista li:last-child {
      border-bottom: none;
    }
    .inativo {
      color: var(--color-muted);
      text-decoration: line-through;
    }
  `,
})
export class CatalogoAdminPage {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(NotificationToastService);

  protected readonly colecoes: { chave: Colecao; titulo: string }[] = [
    { chave: 'tipos', titulo: 'Tipos de imóvel' },
    { chave: 'caracteristicas', titulo: 'Características' },
  ];
  protected readonly dados = {
    tipos: carga(() => this.admin.tipos()),
    caracteristicas: carga(() => this.admin.caracteristicas()),
  };

  protected readonly aberto = signal(false);
  protected readonly salvando = signal(false);
  protected readonly colecao = signal<Colecao>('tipos');
  protected readonly editando = signal<ItemCatalogo | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(80)]],
  });

  private salvarItem(
    c: Colecao,
    item: { id?: number; nome: string; ativo: boolean },
  ): Observable<ItemCatalogo> {
    return c === 'tipos' ? this.admin.salvarTipo(item) : this.admin.salvarCaracteristica(item);
  }

  protected abrir(c: Colecao, item?: ItemCatalogo): void {
    this.colecao.set(c);
    this.editando.set(item ?? null);
    this.form.reset({ nome: item?.nome ?? '' });
    this.aberto.set(true);
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const c = this.colecao();
    const atual = this.editando();
    this.salvando.set(true);
    this.salvarItem(c, {
      id: atual?.id,
      nome: this.form.getRawValue().nome.trim(),
      ativo: atual?.ativo ?? true,
    }).subscribe({
      next: () => {
        this.salvando.set(false);
        this.aberto.set(false);
        this.toast.sucesso('Item salvo.');
        this.dados[c].recarregar();
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        if (!aplicarErrosDeCampo(this.form, e)) {
          this.toast.erro(mensagemDeErro(e));
        }
      },
    });
  }

  protected alternar(c: Colecao, item: ItemCatalogo): void {
    this.salvarItem(c, { id: item.id, nome: item.nome, ativo: !item.ativo }).subscribe({
      next: () => {
        this.toast.sucesso(item.ativo ? 'Item desativado.' : 'Item ativado.');
        this.dados[c].recarregar();
      },
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }
}
