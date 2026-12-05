import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LayoutDashboard, LogOut, LucideAngularModule, Menu, X } from 'lucide-angular';

import { ButtonComponent } from '../button/button.component';

export interface UsuarioNavbar {
  nome: string;
  painelUrl: string;
}

interface LinkNavbar {
  label: string;
  link: string;
  exato?: boolean;
}

/**
 * Barra de navegação pública. Sem usuário: "Entrar" e "Cadastrar-se"; com usuário:
 * "Meu painel" e avatar. No celular os links viram um menu recolhível.
 */
@Component({
  selector: 'app-navbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule, ButtonComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  readonly usuario = input<UsuarioNavbar | null>(null);
  readonly sair = output<void>();

  protected readonly menuAberto = signal(false);
  protected readonly icones = { Menu, X, LayoutDashboard, LogOut };
  protected readonly links: LinkNavbar[] = [
    { label: 'Início', link: '/', exato: true },
    { label: 'Comprar', link: '/comprar' },
    { label: 'Alugar', link: '/alugar' },
    { label: 'Imóveis', link: '/imoveis' },
    { label: 'Sobre nós', link: '/sobre' },
    { label: 'Contato', link: '/contato' },
  ];

  protected iniciais(nome: string): string {
    return nome
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }
}
