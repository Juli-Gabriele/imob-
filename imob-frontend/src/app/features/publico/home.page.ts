import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  FileSignature,
  Handshake,
  KeyRound,
  LucideAngularModule,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-angular';
import { map } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { FavoritarService } from '../../core/services/favoritar.service';
import { ImovelService } from '../../core/services/imovel.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PropertyCardComponent } from '../../shared/components/property-card/property-card.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { FiltroImoveis } from '../../shared/models';
import { carga } from '../../shared/utils/carga';

const FOTO_HERO =
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1920&q=75';
const FOTO_COMPRAR =
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1000&q=70';
const FOTO_ALUGAR =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=70';

@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    PropertyCardComponent,
    SearchBarComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <section class="hero" [style.background-image]="'url(' + fotoHero + ')'">
      <div class="container hero__conteudo">
        <p class="selo">
          <lucide-icon [img]="i.Sparkles" [size]="16" aria-hidden="true" /> Recomendações feitas
          para você
        </p>
        <h1>Encontre o imóvel ideal <span>para viver ou investir</span></h1>
        <p class="hero__texto">
          Compare imóveis para comprar ou alugar, agende visitas, envie propostas e acompanhe tudo
          num só lugar, com a ajuda de corretores credenciados.
        </p>
        <app-search-bar
          class="hero__busca"
          [cidades]="cidades()"
          [tipos]="tipos()"
          (buscar)="buscar($event)"
        />
        <ul class="numeros" aria-label="A Imob+ em números">
          <li>
            <strong>{{ totalImoveis() }}+</strong> imóveis publicados
          </li>
          <li>
            <strong>{{ cidades().length }}</strong> cidades atendidas
          </li>
          <li><strong>100%</strong> anúncios revisados</li>
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="titulo-destaques">
      <div class="container">
        <header class="cabecalho">
          <div>
            <p class="sobretitulo">Destaques</p>
            <h2 id="titulo-destaques">Imóveis em destaque</h2>
            <p class="muted">Os anúncios mais recentes, revisados pela nossa equipe.</p>
          </div>
          <a appButton variante="contorno" routerLink="/imoveis">
            Ver todos os imóveis <lucide-icon [img]="i.ArrowRight" [size]="16" aria-hidden="true" />
          </a>
        </header>
        @if (destaques.carregando()) {
          <div class="grid grid--3">
            @for (n of [1, 2, 3, 4, 5, 6]; track n) {
              <app-skeleton variante="card" />
            }
          </div>
        } @else if (destaques.erro()) {
          <app-empty-state
            tipo="erro"
            titulo="Não foi possível carregar os destaques"
            [mensagem]="destaques.erro()"
          >
            <button appButton variante="contorno" type="button" (click)="destaques.recarregar()">
              Tentar novamente
            </button>
          </app-empty-state>
        } @else {
          <div class="grid grid--3">
            @for (imovel of destaques.valor(); track imovel.id) {
              <app-property-card
                [imovel]="imovel"
                [favorito]="favoritos.ids().has(imovel.id)"
                (favoritar)="favoritos.alternar($event)"
              />
            }
          </div>
        }
      </div>
    </section>

    <section class="section section--light" aria-labelledby="titulo-compat">
      <div class="container compat">
        <div class="compat__texto">
          <p class="sobretitulo">Compatibilidade inteligente</p>
          <h2 id="titulo-compat">
            Diga o que procura. A gente mostra o quanto cada imóvel combina com você.
          </h2>
          <p class="muted">
            Cadastre suas preferências (finalidade, região, faixa de preço, quartos e
            características) e receba uma nota de 0 a 100 para cada imóvel, com a explicação de cada
            critério.
          </p>
          <ul class="lista-check">
            @for (item of vantagensCompat; track item) {
              <li><lucide-icon [img]="i.Check" [size]="18" aria-hidden="true" /> {{ item }}</li>
            }
          </ul>
          <a appButton [routerLink]="linkPreferencias()">
            {{
              auth.tem('CLIENTE') ? 'Ver meus imóveis compatíveis' : 'Cadastrar minhas preferências'
            }}
          </a>
        </div>
        <div class="compat__exemplo card" aria-hidden="true">
          <img [src]="fotoAlugar" alt="" />
          <div class="compat__nota">
            <span class="nota">92%</span>
            <div>
              <strong>Apartamento com varanda gourmet</strong>
              <p class="muted">Pinheiros, São Paulo - SP</p>
            </div>
          </div>
          <ul class="criterios">
            @for (c of criteriosExemplo; track c.nome) {
              <li>
                <span>{{ c.nome }}</span>
                <span class="barra"><span [style.width.%]="c.nota"></span></span>
                <span class="valor">{{ c.nota }}%</span>
              </li>
            }
          </ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="titulo-finalidade">
      <div class="container">
        <header class="cabecalho cabecalho--centro">
          <p class="sobretitulo">Comprar ou alugar</p>
          <h2 id="titulo-finalidade">O que você está buscando?</h2>
        </header>
        <div class="grid grid--2">
          <a
            class="finalidade"
            routerLink="/comprar"
            [style.background-image]="'url(' + fotoComprar + ')'"
          >
            <span class="finalidade__conteudo">
              <lucide-icon [img]="i.KeyRound" [size]="28" aria-hidden="true" />
              <strong>Quero comprar</strong>
              <span
                >Casas, apartamentos e coberturas à venda com preço, condomínio e IPTU claros.</span
              >
              <span class="finalidade__link"
                >Ver imóveis à venda
                <lucide-icon [img]="i.ArrowRight" [size]="16" aria-hidden="true"
              /></span>
            </span>
          </a>
          <a
            class="finalidade"
            routerLink="/alugar"
            [style.background-image]="'url(' + fotoAlugar + ')'"
          >
            <span class="finalidade__conteudo">
              <lucide-icon [img]="i.Handshake" [size]="28" aria-hidden="true" />
              <strong>Quero alugar</strong>
              <span>Encontre imóveis para alugar e agende a visita direto pela plataforma.</span>
              <span class="finalidade__link"
                >Ver imóveis para alugar
                <lucide-icon [img]="i.ArrowRight" [size]="16" aria-hidden="true"
              /></span>
            </span>
          </a>
        </div>
      </div>
    </section>

    <section class="section section--light" aria-labelledby="titulo-como">
      <div class="container">
        <header class="cabecalho cabecalho--centro">
          <p class="sobretitulo">Como funciona</p>
          <h2 id="titulo-como">Do primeiro clique às chaves na mão</h2>
        </header>
        <ol class="passos">
          @for (p of passos; track p.titulo; let n = $index) {
            <li class="card passo">
              <span class="passo__icone"
                ><lucide-icon [img]="p.icone" [size]="24" aria-hidden="true"
              /></span>
              <span class="passo__numero">Passo {{ n + 1 }}</span>
              <h3>{{ p.titulo }}</h3>
              <p class="muted">{{ p.texto }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section class="section" aria-labelledby="titulo-confianca">
      <div class="container">
        <div class="grid grid--3 confianca">
          @for (c of confianca; track c.titulo) {
            <div class="confianca__item">
              <lucide-icon [img]="c.icone" [size]="28" aria-hidden="true" />
              <div>
                <h3 [id]="$first ? 'titulo-confianca' : null">{{ c.titulo }}</h3>
                <p class="muted">{{ c.texto }}</p>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="cta" aria-labelledby="titulo-cta">
      <div class="container cta__conteudo">
        <div>
          <h2 id="titulo-cta">Tem um imóvel para vender ou alugar?</h2>
          <p>
            Cadastre-se como proprietário, publique o anúncio e acompanhe visitas, propostas e
            negociações pelo painel.
          </p>
        </div>
        <div class="cta__acoes">
          <a appButton tamanho="lg" routerLink="/cadastro/proprietario">Anunciar meu imóvel</a>
          <a
            appButton
            tamanho="lg"
            variante="fantasma"
            class="cta__secundario"
            routerLink="/contato"
            >Falar com um corretor</a
          >
        </div>
      </div>
    </section>
  `,
  styles: `
    .hero {
      position: relative;
      isolation: isolate;
      background-size: cover;
      background-position: center;
      color: var(--color-on-dark);
      padding: var(--space-8) 0 var(--space-7);
    }
    .hero::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(
        100deg,
        rgba(11, 31, 68, 0.92) 0%,
        rgba(11, 31, 68, 0.75) 45%,
        rgba(11, 31, 68, 0.35) 100%
      );
    }
    .hero__conteudo {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    .selo {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      align-self: flex-start;
      margin: 0;
      padding: var(--space-1) var(--space-3);
      border-radius: var(--radius-pill);
      background: rgba(255, 255, 255, 0.14);
      font-size: var(--font-size-sm);
      font-weight: 600;
    }
    h1 {
      margin: 0;
      max-width: 720px;
      color: var(--color-on-dark);
      font-size: clamp(2rem, 5vw, 3.25rem);
      line-height: 1.1;
      letter-spacing: -0.02em;
    }
    h1 span {
      display: block;
      color: #93b4ff;
    }
    .hero__texto {
      margin: 0;
      max-width: 620px;
      font-size: var(--font-size-lg);
      color: var(--color-on-dark-muted);
    }
    .hero__busca {
      display: block;
      margin-top: var(--space-4);
      color: var(--color-text);
    }
    .numeros {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-5);
      margin: var(--space-3) 0 0;
      padding: 0;
      list-style: none;
      color: var(--color-on-dark-muted);
    }
    .numeros strong {
      display: block;
      font-size: var(--font-size-2xl);
      color: var(--color-on-dark);
    }
    @media (min-width: 1024px) {
      .hero {
        padding: 7rem 0 var(--space-8);
      }
    }

    .cabecalho {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
    }
    .cabecalho--centro {
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .cabecalho h2,
    .compat h2,
    .cta h2 {
      margin: 0;
      font-size: clamp(1.5rem, 3vw, 2rem);
      color: var(--color-navy);
    }
    .cabecalho p {
      margin: var(--space-1) 0 0;
    }
    .sobretitulo {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-sm);
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--color-primary);
    }

    .compat {
      display: grid;
      gap: var(--space-7);
      align-items: center;
    }
    @media (min-width: 1024px) {
      .compat {
        grid-template-columns: 1.1fr 1fr;
      }
    }
    .compat__texto {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      align-items: flex-start;
    }
    .compat__texto p {
      margin: 0;
    }
    .lista-check {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .lista-check li {
      display: flex;
      gap: var(--space-2);
      align-items: center;
      font-weight: 500;
    }
    .lista-check lucide-icon {
      color: var(--color-success);
      flex-shrink: 0;
    }
    .compat__exemplo {
      padding: 0;
      overflow: hidden;
      max-width: 460px;
      justify-self: center;
      width: 100%;
    }
    .compat__exemplo img {
      width: 100%;
      height: 200px;
      object-fit: cover;
      display: block;
    }
    .compat__nota {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      padding: var(--space-4) var(--space-5) 0;
    }
    .compat__nota p {
      margin: 0;
      font-size: var(--font-size-sm);
    }
    .nota {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-success-soft);
      color: var(--color-success);
      font-weight: 800;
    }
    .criterios {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: var(--space-4) var(--space-5) var(--space-5);
      list-style: none;
      font-size: var(--font-size-sm);
    }
    .criterios li {
      display: grid;
      grid-template-columns: 110px 1fr 40px;
      gap: var(--space-2);
      align-items: center;
    }
    .barra {
      height: 8px;
      border-radius: var(--radius-pill);
      background: var(--color-light);
      overflow: hidden;
    }
    .barra span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--color-primary);
    }
    .valor {
      text-align: right;
      font-weight: 600;
    }

    .finalidade {
      position: relative;
      isolation: isolate;
      display: flex;
      align-items: flex-end;
      min-height: 300px;
      border-radius: var(--radius-card);
      overflow: hidden;
      background-size: cover;
      background-position: center;
      color: var(--color-on-dark);
      text-decoration: none;
      box-shadow: var(--shadow);
      transition:
        transform var(--transition),
        box-shadow var(--transition);
    }
    .finalidade::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(180deg, rgba(11, 31, 68, 0.1) 0%, rgba(11, 31, 68, 0.88) 75%);
    }
    .finalidade:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-lg);
    }
    .finalidade__conteudo {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding: var(--space-5);
    }
    .finalidade strong {
      font-size: var(--font-size-xl);
    }
    .finalidade__link {
      display: inline-flex;
      gap: var(--space-2);
      align-items: center;
      font-weight: 600;
      color: #93b4ff;
    }

    .passos {
      display: grid;
      gap: var(--space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (min-width: 576px) {
      .passos {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (min-width: 1024px) {
      .passos {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .passo {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }
    .passo h3 {
      margin: 0;
      font-size: var(--font-size-lg);
      color: var(--color-navy);
    }
    .passo p {
      margin: 0;
    }
    .passo__icone {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-field);
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    .passo__numero {
      font-size: var(--font-size-xs);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--color-muted);
    }

    .confianca__item {
      display: flex;
      gap: var(--space-3);
    }
    .confianca__item lucide-icon {
      color: var(--color-primary);
      flex-shrink: 0;
    }
    .confianca__item h3 {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-md);
      color: var(--color-navy);
    }
    .confianca__item p {
      margin: 0;
    }

    .cta {
      background: var(--color-navy);
      color: var(--color-on-dark);
      padding: var(--space-7) 0;
    }
    .cta h2 {
      color: var(--color-on-dark);
    }
    .cta p {
      margin: var(--space-2) 0 0;
      color: var(--color-on-dark-muted);
      max-width: 560px;
    }
    .cta__conteudo {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-5);
      align-items: center;
      justify-content: space-between;
    }
    .cta__acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
    }
    a.cta__secundario {
      color: var(--color-on-dark);
      border: 1px solid rgba(255, 255, 255, 0.4);
    }
    a.cta__secundario:hover {
      background: rgba(255, 255, 255, 0.1);
    }
  `,
})
export class HomePage {
  protected readonly auth = inject(AuthService);
  protected readonly favoritos = inject(FavoritarService);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly imoveis = inject(ImovelService);

  protected readonly i = { ArrowRight, Check, Handshake, KeyRound, Sparkles };
  protected readonly fotoHero = FOTO_HERO;
  protected readonly fotoComprar = FOTO_COMPRAR;
  protected readonly fotoAlugar = FOTO_ALUGAR;

  protected readonly destaques = carga(() => this.imoveis.destaques(6));
  private readonly contagem = carga(() =>
    this.imoveis.buscar({}, { size: 1 }).pipe(map((p) => p.totalElements)),
  );
  private readonly listaCidades = carga(() => this.catalogo.cidades().pipe(map((p) => p.content)));
  private readonly listaTipos = carga(() => this.catalogo.tipos());

  protected readonly cidades = computed(() => this.listaCidades.valor() ?? []);
  protected readonly tipos = computed(() => this.listaTipos.valor() ?? []);
  protected readonly totalImoveis = computed(() => this.contagem.valor() ?? 0);
  protected readonly linkPreferencias = computed(() =>
    this.auth.tem('CLIENTE')
      ? '/cliente/compativeis'
      : this.auth.logado()
        ? '/cliente/preferencias'
        : '/cadastro/cliente',
  );

  protected readonly vantagensCompat = [
    'Nota de compatibilidade de 0 a 100 em cada imóvel',
    'Critérios atendidos, parciais e não atendidos explicados',
    'Avisos quando surgirem imóveis que combinam com você',
  ];
  protected readonly criteriosExemplo = [
    { nome: 'Preço', nota: 100 },
    { nome: 'Localização', nota: 100 },
    { nome: 'Quartos', nota: 100 },
    { nome: 'Características', nota: 67 },
  ];
  protected readonly passos = [
    {
      icone: Search,
      titulo: 'Busque',
      texto: 'Filtre por cidade, bairro, preço, quartos e características.',
    },
    {
      icone: CalendarCheck,
      titulo: 'Agende a visita',
      texto: 'Escolha um horário livre e o corretor confirma pra você.',
    },
    {
      icone: FileSignature,
      titulo: 'Envie a proposta',
      texto: 'Faça sua oferta, receba contrapropostas e decida com calma.',
    },
    {
      icone: KeyRound,
      titulo: 'Feche o negócio',
      texto: 'Acompanhe documentação e assinatura até a entrega das chaves.',
    },
  ];
  protected readonly confianca = [
    {
      icone: ShieldCheck,
      titulo: 'Anúncios revisados',
      texto: 'Todo imóvel passa pela aprovação da equipe antes de ser publicado.',
    },
    {
      icone: BadgeCheck,
      titulo: 'Corretores credenciados',
      texto: 'Atendimento por corretores com CRECI ativo, do contato ao contrato.',
    },
    {
      icone: MessageSquare,
      titulo: 'Tudo registrado',
      texto: 'Mensagens, visitas e propostas ficam no histórico da plataforma.',
    },
  ];

  protected buscar(filtro: FiltroImoveis): void {
    const destino =
      filtro.finalidade === 'VENDA'
        ? '/comprar'
        : filtro.finalidade === 'ALUGUEL'
          ? '/alugar'
          : '/imoveis';
    const { finalidade: _f, ...resto } = filtro;
    void this.router.navigate([destino], { queryParams: resto });
  }
}
