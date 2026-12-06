import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, map, of } from 'rxjs';

import { mensagemDeErro } from '../../core/http/erros';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { AdminService } from '../../core/services/gestao.service';
import { ImovelService } from '../../core/services/imovel.service';
import { NotificationToastService } from '../../core/services/notification-toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ImageGalleryComponent } from '../../shared/components/image-gallery/image-gallery.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ImovelDetalhe, ImovelResumo, StatusAprovacao } from '../../shared/models';
import { AreaPipe } from '../../shared/pipes/area.pipe';
import { MoedaBrlPipe } from '../../shared/pipes/moeda-brl.pipe';
import { carga } from '../../shared/utils/carga';
import { executarAcao } from '../../shared/utils/acao';
import { FotoPipe } from '../../shared/pipes/foto.pipe';

@Component({
  selector: 'app-imoveis-admin-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    ButtonComponent,
    EmptyStateComponent,
    ImageGalleryComponent,
    ModalComponent,
    PageHeaderComponent,
    PaginationComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    AreaPipe,
    MoedaBrlPipe,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Imóveis"
        subtitulo="Revise os anúncios antes da publicação e acompanhe todos os imóveis."
      />

      <div class="abas" role="group" aria-label="Filtrar por situação">
        @for (s of filtros; track s.valor) {
          <button
            type="button"
            [attr.aria-pressed]="status() === s.valor"
            (click)="trocar(s.valor)"
          >
            {{ s.label }}
          </button>
        }
      </div>

      @if (lista.carregando()) {
        <app-skeleton variante="linha-tabela" [linhas]="5" />
      } @else if (lista.erro()) {
        <app-empty-state tipo="erro" titulo="Não foi possível carregar" [mensagem]="lista.erro()" />
      } @else if (lista.valor(); as p) {
        <ul class="lista">
          @for (im of p.content; track im.id) {
            <li class="card item">
              <img [src]="im.capaUrl | foto | async" alt="" />
              <div class="info">
                <strong>{{ im.titulo }}</strong>
                <span class="muted"
                  >{{ im.tipo }} · {{ im.bairro }}, {{ im.cidade }} - {{ im.uf }}</span
                >
                <span class="muted">
                  {{ im.venda ? 'Venda ' : '' }}{{ im.venda ? (im.precoVenda | moedaBrl: true) : ''
                  }}{{ im.venda && im.aluguel ? ' · ' : '' }}{{ im.aluguel ? 'Aluguel ' : ''
                  }}{{ im.aluguel ? (im.valorAluguel | moedaBrl: true) : '' }}
                </span>
              </div>
              <app-status-badge [status]="im.statusAprovacao" />
              <div class="acoes-linha">
                <button
                  appButton
                  type="button"
                  tamanho="sm"
                  variante="contorno"
                  (click)="revisar(im)"
                >
                  {{ im.statusAprovacao === 'PENDENTE' ? 'Revisar' : 'Detalhes' }}
                </button>
                @if (im.statusAprovacao === 'APROVADO') {
                  <a appButton tamanho="sm" variante="fantasma" [routerLink]="['/imoveis', im.id]"
                    >Ver anúncio</a
                  >
                }
              </div>
            </li>
          } @empty {
            <app-empty-state
              [titulo]="status() === 'PENDENTE' ? 'Fila vazia' : 'Nenhum imóvel'"
              [mensagem]="status() === 'PENDENTE' ? 'Nenhum anúncio aguardando revisão.' : ''"
            />
          }
        </ul>
        <app-pagination
          [page]="p.page"
          [totalPages]="p.totalPages"
          [totalElements]="p.totalElements"
          [size]="p.size"
          (pageChange)="pagina.set($event)"
        />
      }
    </div>

    <app-modal
      [titulo]="detalhe.valor()?.titulo ?? 'Imóvel'"
      tamanho="lg"
      [(aberto)]="revisaoAberta"
    >
      @if (detalhe.carregando()) {
        <app-skeleton variante="bloco" [altura]="300" />
      } @else if (detalhe.valor(); as im) {
        <div class="stack">
          <app-image-gallery [imagens]="galeria()" />
          <dl class="dl-grid">
            <div>
              <dt>Proprietário</dt>
              <dd>{{ im.proprietarioNome ?? '—' }}</dd>
            </div>
            <div>
              <dt>Tipo</dt>
              <dd>{{ im.tipo.nome }}</dd>
            </div>
            <div>
              <dt>Endereço</dt>
              <dd>
                {{ im.localizacao.logradouro }} {{ im.localizacao.numero }},
                {{ im.localizacao.bairro }} - {{ im.localizacao.cidade }}
              </dd>
            </div>
            <div>
              <dt>Área</dt>
              <dd>{{ im.areaTotal | area }}</dd>
            </div>
            <div>
              <dt>Cômodos</dt>
              <dd>{{ im.quartos }} qto · {{ im.banheiros }} banh · {{ im.vagas }} vaga(s)</dd>
            </div>
            <div>
              <dt>Fotos</dt>
              <dd>{{ im.imagens.length }}</dd>
            </div>
          </dl>
          <p class="descricao">{{ im.descricao || 'Sem descrição.' }}</p>
          @if (im.motivoRejeicao) {
            <p class="alerta-erro">Rejeitado: {{ im.motivoRejeicao }}</p>
          }
          <div class="corretor">
            <label for="adm-corretor"><strong>Corretor responsável</strong></label>
            <select
              id="adm-corretor"
              class="native-select"
              [value]="im.corretorId ?? ''"
              (change)="definirCorretor(im, $any($event.target).value)"
            >
              <option value="">Sem corretor</option>
              @for (c of corretores.valor(); track c.id) {
                <option [value]="c.id">{{ c.nome }}</option>
              }
            </select>
          </div>
        </div>
      }
      <ng-container modal-rodape>
        @if (detalhe.valor()?.statusAprovacao === 'PENDENTE') {
          <button appButton type="button" variante="perigo" (click)="rejeitar()">Rejeitar</button>
          <button appButton type="button" [carregando]="salvando()" (click)="aprovar()">
            Aprovar e publicar
          </button>
        } @else {
          <button appButton type="button" variante="fantasma" (click)="revisaoAberta.set(false)">
            Fechar
          </button>
        }
      </ng-container>
    </app-modal>
  `,
  styles: `
    .lista {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .item {
      display: grid;
      grid-template-columns: 96px 1fr;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-3);
    }
    @media (min-width: 768px) {
      .item {
        grid-template-columns: 96px 1fr auto auto;
      }
    }
    .item img {
      width: 96px;
      height: 72px;
      object-fit: cover;
      border-radius: var(--radius-field);
      background: var(--color-light);
    }
    .info {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .info .muted {
      font-size: var(--font-size-sm);
    }
    .descricao {
      margin: 0;
      white-space: pre-line;
    }
    .corretor {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      max-width: 320px;
    }
  `,
})
export class ImoveisAdminPage {
  private readonly imoveis = inject(ImovelService);
  private readonly admin = inject(AdminService);
  private readonly toast = inject(NotificationToastService);
  private readonly confirmacao = inject(ConfirmDialogService);

  protected readonly filtros: { valor: StatusAprovacao; label: string }[] = [
    { valor: 'PENDENTE', label: 'Aguardando revisão' },
    { valor: 'APROVADO', label: 'Publicados' },
    { valor: 'REJEITADO', label: 'Rejeitados' },
    { valor: 'RASCUNHO', label: 'Rascunhos' },
    { valor: 'RETIRADO', label: 'Retirados' },
  ];
  protected readonly status = signal<StatusAprovacao>('PENDENTE');
  protected readonly pagina = signal(0);
  protected readonly lista = carga(
    (p) => this.imoveis.porAprovacao(p.s, { page: p.page, size: 10 }),
    () => ({ s: this.status(), page: this.pagina() }),
  );
  protected readonly corretores = carga(() =>
    this.admin
      .usuarios({ papel: 'CORRETOR', status: 'ATIVA', size: 100 })
      .pipe(map((p) => p.content)),
  );

  protected readonly revisaoAberta = signal(false);
  private readonly selecionado = signal<number | null>(null);
  protected readonly detalhe = carga<ImovelDetalhe | undefined, number | null>(
    (id) => (id ? this.imoveis.detalhe(id) : of(undefined)),
    () => this.selecionado(),
  );
  protected readonly galeria = computed(() =>
    (this.detalhe.valor()?.imagens ?? []).map((img, n) => ({ url: img.url, alt: `Foto ${n + 1}` })),
  );
  protected readonly salvando = signal(false);

  protected trocar(s: StatusAprovacao): void {
    this.status.set(s);
    this.pagina.set(0);
  }

  protected revisar(im: ImovelResumo): void {
    this.selecionado.set(im.id);
    this.detalhe.recarregar();
    this.revisaoAberta.set(true);
  }

  private executar(acao: Observable<unknown>, mensagem: string): void {
    executarAcao(acao, this.toast, mensagem, {
      salvando: this.salvando,
      aoConcluir: () => {
        this.revisaoAberta.set(false);
        this.lista.recarregar();
      },
    });
  }

  protected aprovar(): void {
    const id = this.selecionado();
    if (id) {
      this.executar(this.imoveis.aprovar(id), 'Anúncio aprovado e publicado.');
    }
  }

  protected async rejeitar(): Promise<void> {
    const id = this.selecionado();
    if (!id) {
      return;
    }
    const r = await this.confirmacao.abrir({
      titulo: 'Rejeitar anúncio',
      mensagem: 'O proprietário recebe o motivo e pode corrigir e reenviar.',
      textoConfirmar: 'Rejeitar',
      perigo: true,
      pedirJustificativa: true,
      rotuloJustificativa: 'Motivo da rejeição',
    });
    if (r.confirmado) {
      this.executar(
        this.imoveis.rejeitar(id, r.justificativa ?? ''),
        'Anúncio rejeitado. O proprietário foi avisado.',
      );
    }
  }

  protected definirCorretor(im: ImovelDetalhe, valor: string): void {
    this.imoveis.definirCorretor(im.id, valor ? Number(valor) : null).subscribe({
      next: () => this.toast.sucesso('Corretor responsável atualizado.'),
      error: (e: unknown) => this.toast.erro(mensagemDeErro(e)),
    });
  }
}
