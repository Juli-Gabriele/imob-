import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideAngularModule, MessageCircle } from 'lucide-angular';
import { of } from 'rxjs';

import { MensagemService } from '../../core/services/comunicacao.service';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { CorretorContato } from '../../shared/models';
import { carga } from '../../shared/utils/carga';

/** Mensagens: lista os corretores e abre o WhatsApp de cada um. */
@Component({
  selector: 'app-mensagens-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LucideAngularModule,
    ButtonComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  template: `
    <div class="painel-pagina">
      <app-page-header
        titulo="Falar com o corretor"
        subtitulo="Escolha um corretor e converse pelo WhatsApp."
      />

      @if (corretores.carregando()) {
        <app-skeleton variante="texto" [linhas]="4" />
      } @else if (corretores.erro()) {
        <app-empty-state tipo="erro" titulo="Erro ao carregar" [mensagem]="corretores.erro()" />
      } @else {
        <ul class="corretores">
          @for (c of corretores.valor(); track c.id) {
            <li class="card corretor">
              <span class="avatar" aria-hidden="true">{{ inicial(c.nome) }}</span>
              <div class="corretor__texto">
                <strong>{{ c.nome }}</strong>
                <span class="muted">CRECI {{ c.creci }}/{{ c.creciUf }}</span>
              </div>
              <button
                appButton
                type="button"
                tamanho="sm"
                (click)="falarNoWhatsapp(c)"
                [attr.aria-label]="'Falar com ' + c.nome + ' no WhatsApp'"
              >
                <lucide-icon [img]="iconeWhatsapp" [size]="16" aria-hidden="true" />
                WhatsApp
              </button>
            </li>
          } @empty {
            <li>
              <app-empty-state
                titulo="Nenhum corretor disponível"
                mensagem="Ainda não há corretores cadastrados."
              />
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .corretores {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--space-3);
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    }
    .corretor {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }
    .corretor__texto {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-navy);
      color: var(--color-on-dark);
      font-weight: 700;
    }
  `,
})
export class MensagensPage {
  private readonly servico = inject(MensagemService);
  private readonly whatsapp = inject(WhatsappService);

  protected readonly iconeWhatsapp = MessageCircle;
  protected readonly corretores = carga(() => this.servico.corretores());

  protected falarNoWhatsapp(c: CorretorContato): void {
    void this.whatsapp.conversar(of(c.whatsapp), 'CORRETOR');
  }

  protected inicial(nome: string): string {
    return nome.trim().charAt(0).toUpperCase() || '?';
  }
}
