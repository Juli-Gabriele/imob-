import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Bell, ChevronDown, LogOut, LucideAngularModule, Menu, PanelLeftClose, PanelLeftOpen, UserRound, X } from 'lucide-angular';

import { AuthService } from '../../../core/auth/auth.service';
import { NotificacaoService } from '../../../core/services/comunicacao.service';
import { Papel } from '../../models';
import { BASE_AREA } from '../../utils/areas';
import { MENUS, TITULOS_PAPEL } from './menus';

/**
 * Layout dos painéis: sidebar azul-marinho recolhível (gaveta no celular), header com
 * nome do usuário, sino com contador e menu de perfil.
 * O menu vem do perfil (`papel`, definido na rota); o nome vem do AuthService e o
 * contador, das notificações.
 */
@Component({
  selector: 'app-dashboard-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './dashboard-layout.component.html',
  styleUrl: './dashboard-layout.component.css',
})
export class DashboardLayoutComponent {
  /** Perfil da área, vindo de `data: { papel }` na rota (component input binding). */
  readonly papel = input<Papel>('CLIENTE');

  private readonly auth = inject(AuthService);
  protected readonly nomeUsuario = this.auth.nomeExibicao;
  protected readonly naoLidas = inject(NotificacaoService).naoLidas;

  protected readonly recolhida = signal(false);
  protected readonly gavetaAberta = signal(false);
  protected readonly menuPerfilAberto = signal(false);
  protected readonly icones = { Bell, ChevronDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound, X };

  protected readonly itens = computed(() => MENUS[this.papel()]);
  protected readonly titulo = computed(() => TITULOS_PAPEL[this.papel()]);
  protected readonly linkNotificacoes = computed(() => `${BASE_AREA[this.papel()]}/notificacoes`);
  protected readonly linkPerfil = computed(() => `${BASE_AREA[this.papel()]}/perfil`);

  protected sair(): void {
    this.auth.logout();
  }

  protected fecharGaveta(): void {
    this.gavetaAberta.set(false);
  }
}
