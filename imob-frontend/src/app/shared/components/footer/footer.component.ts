import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Facebook,
  Instagram,
  Linkedin,
  LucideAngularModule,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-angular';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <footer class="rodape">
      <div class="container colunas">
        <section>
          <p class="logo">Imob<span class="mais">+</span></p>
          <p class="descricao">
            Encontre o imóvel ideal para comprar ou alugar, com recomendações feitas para você.
          </p>
          <ul class="redes" aria-label="Redes sociais">
            <li>
              <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram"
                ><lucide-icon [img]="icones.Instagram" [size]="20" aria-hidden="true"
              /></a>
            </li>
            <li>
              <a href="https://facebook.com" target="_blank" rel="noopener" aria-label="Facebook"
                ><lucide-icon [img]="icones.Facebook" [size]="20" aria-hidden="true"
              /></a>
            </li>
            <li>
              <a href="https://linkedin.com" target="_blank" rel="noopener" aria-label="LinkedIn"
                ><lucide-icon [img]="icones.Linkedin" [size]="20" aria-hidden="true"
              /></a>
            </li>
            <li>
              <a href="https://youtube.com" target="_blank" rel="noopener" aria-label="YouTube"
                ><lucide-icon [img]="icones.Youtube" [size]="20" aria-hidden="true"
              /></a>
            </li>
          </ul>
        </section>
        <nav aria-label="Imóveis">
          <h2 class="titulo">Imóveis</h2>
          <ul>
            <li><a routerLink="/comprar">Comprar</a></li>
            <li><a routerLink="/alugar">Alugar</a></li>
            <li><a routerLink="/imoveis">Todos os imóveis</a></li>
          </ul>
        </nav>
        <nav aria-label="Institucional">
          <h2 class="titulo">Institucional</h2>
          <ul>
            <li><a routerLink="/sobre">Sobre nós</a></li>
            <li><a routerLink="/contato">Contato</a></li>
            <li><a routerLink="/cadastro">Anuncie seu imóvel</a></li>
          </ul>
        </nav>
        <section>
          <h2 class="titulo">Contato</h2>
          <ul class="contatos">
            <li>
              <lucide-icon [img]="icones.Phone" [size]="16" aria-hidden="true" />
              <a href="https://wa.me/5534991289645" target="_blank" rel="noopener"
                >(34) 99128-9645</a
              >
            </li>
            <li>
              <lucide-icon [img]="icones.Mail" [size]="16" aria-hidden="true" />
              <a href="mailto:juligabriele30@gmail.com">juligabriele30&#64;gmail.com</a>
            </li>
            <li>
              <lucide-icon [img]="icones.MapPin" [size]="16" aria-hidden="true" /> Patrocínio - MG
            </li>
          </ul>
        </section>
      </div>
      <div class="container direitos">© {{ ano }} Imob+. Todos os direitos reservados.</div>
    </footer>
  `,
  styles: `
    .rodape {
      background: var(--color-navy);
      color: var(--color-on-dark-muted);
      padding-top: var(--space-7);
    }
    .colunas {
      display: grid;
      gap: var(--space-6);
      grid-template-columns: 1fr;
    }
    @media (min-width: 768px) {
      .colunas {
        grid-template-columns: 2fr 1fr 1fr 1.5fr;
      }
    }
    .logo {
      font-size: var(--font-size-xl);
      font-weight: 800;
      color: var(--color-on-dark);
      margin-bottom: var(--space-2);
    }
    .mais {
      color: #60a5fa;
    }
    .descricao {
      max-width: 320px;
      font-size: var(--font-size-sm);
    }
    .titulo {
      font-size: var(--font-size-md);
      color: var(--color-on-dark);
      margin-bottom: var(--space-3);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      font-size: var(--font-size-sm);
    }
    a {
      color: var(--color-on-dark-muted);
    }
    a:hover {
      color: var(--color-on-dark);
    }
    .redes {
      flex-direction: row;
      gap: var(--space-3);
      margin-top: var(--space-4);
    }
    .redes a {
      display: inline-flex;
      padding: var(--space-2);
      border-radius: 50%;
      background: var(--color-navy-soft);
      color: var(--color-on-dark);
    }
    .contatos li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .direitos {
      margin-top: var(--space-6);
      padding-block: var(--space-4);
      border-top: 1px solid var(--color-navy-soft);
      font-size: var(--font-size-xs);
    }
  `,
})
export class FooterComponent {
  protected readonly ano = new Date().getFullYear();
  protected readonly icones = { Facebook, Instagram, Linkedin, Youtube, Mail, MapPin, Phone };
}
