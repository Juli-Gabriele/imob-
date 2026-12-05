import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Eye, HeartHandshake, LucideAngularModule, Target } from 'lucide-angular';

import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-sobre-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule, ButtonComponent],
  template: `
    <section class="topo">
      <div class="container topo__conteudo">
        <p class="sobretitulo">Sobre a Imob+</p>
        <h1>Tecnologia e gente boa para facilitar a busca pelo imóvel certo.</h1>
        <p class="lead">
          A Imob+ conecta clientes, proprietários e corretores numa só plataforma: anúncios
          revisados, recomendações por compatibilidade e todo o caminho da visita ao contrato
          registrado.
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container grid grid--3">
        @for (v of valores; track v.titulo) {
          <article class="card valor">
            <span class="icone"
              ><lucide-icon [img]="v.icone" [size]="24" aria-hidden="true"
            /></span>
            <h2>{{ v.titulo }}</h2>
            <p class="muted">{{ v.texto }}</p>
          </article>
        }
      </div>
    </section>

    <section class="section section--light">
      <div class="container historia">
        <img
          src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=70"
          alt="Corretora entregando as chaves de um imóvel"
        />
        <div class="stack">
          <h2>Nossa história</h2>
          <p>
            Nascemos da experiência de quem já procurou imóvel e se perdeu em anúncios
            desatualizados, visitas desencontradas e propostas sem resposta. Criamos um processo
            claro, em que cada etapa tem responsável, prazo e histórico.
          </p>
          <ul class="numeros">
            <li><strong>+2.400</strong> visitas agendadas</li>
            <li><strong>+850</strong> negócios fechados</li>
            <li><strong>98%</strong> dos anúncios revisados em até 24h</li>
          </ul>
          <div class="row">
            <a appButton routerLink="/imoveis">Ver imóveis</a>
            <a appButton variante="contorno" routerLink="/contato">Fale conosco</a>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: `
    .topo {
      background: var(--color-navy);
      color: var(--color-on-dark);
      padding: var(--space-8) 0 var(--space-7);
    }
    .topo__conteudo {
      max-width: 820px;
    }
    .topo h1 {
      margin: 0 0 var(--space-3);
      font-size: clamp(1.75rem, 4vw, 2.6rem);
      line-height: 1.15;
    }
    .lead {
      margin: 0;
      color: var(--color-on-dark-muted);
      font-size: var(--font-size-lg);
    }
    .sobretitulo {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-sm);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #93b4ff;
    }
    .valor h2 {
      margin: var(--space-3) 0 var(--space-2);
      font-size: var(--font-size-lg);
      color: var(--color-navy);
    }
    .valor p {
      margin: 0;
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
    .historia {
      display: grid;
      gap: var(--space-6);
      align-items: center;
    }
    @media (min-width: 1024px) {
      .historia {
        grid-template-columns: 1fr 1fr;
      }
    }
    .historia img {
      width: 100%;
      border-radius: var(--radius-card);
      box-shadow: var(--shadow);
      aspect-ratio: 4 / 3;
      object-fit: cover;
    }
    .historia h2 {
      margin: 0;
      color: var(--color-navy);
      font-size: var(--font-size-2xl);
    }
    .historia p {
      margin: 0;
    }
    .numeros {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-5);
      margin: 0;
      padding: 0;
      list-style: none;
      color: var(--color-muted);
    }
    .numeros strong {
      display: block;
      font-size: var(--font-size-xl);
      color: var(--color-primary);
    }
  `,
})
export class SobrePage {
  protected readonly valores = [
    {
      icone: Target,
      titulo: 'Missão',
      texto: 'Tornar a compra e o aluguel de imóveis simples, transparentes e seguros.',
    },
    {
      icone: Eye,
      titulo: 'Visão',
      texto: 'Ser a plataforma imobiliária mais confiável para quem busca e para quem anuncia.',
    },
    {
      icone: HeartHandshake,
      titulo: 'Valores',
      texto: 'Transparência, respeito ao cliente, dados protegidos e atendimento humano.',
    },
  ];
}
