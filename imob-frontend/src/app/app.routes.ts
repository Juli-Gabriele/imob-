import { Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './core/auth/guards';
import { Papel } from './shared/models';
import { PublicLayoutComponent } from './shared/layouts/public-layout/public-layout.component';

const painel = () =>
  import('./shared/layouts/dashboard-layout/dashboard-layout.component').then(
    (m) => m.DashboardLayoutComponent,
  );

// Páginas compartilhadas entre os painéis (o comportamento muda pelo papel do usuário).
const comum = {
  notificacoes: () => import('./features/painel/notificacoes.page').then((m) => m.NotificacoesPage),
  perfil: () => import('./features/painel/perfil.page').then((m) => m.PerfilPage),
  mensagens: () => import('./features/painel/mensagens.page').then((m) => m.MensagensPage),
  visitas: () => import('./features/painel/visitas.page').then((m) => m.VisitasPage),
  propostas: () => import('./features/painel/propostas.page').then((m) => m.PropostasPage),
  negociacoes: () => import('./features/painel/negociacoes.page').then((m) => m.NegociacoesPage),
  contratos: () => import('./features/painel/contratos.page').then((m) => m.ContratosPage),
};

function area(papel: Papel): Pick<Routes[number], 'loadComponent' | 'canActivate' | 'data'> {
  return { loadComponent: painel, canActivate: [authGuard, roleGuard([papel])], data: { papel } };
}

export const routes: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        title: 'Imob+ | Encontre o imóvel ideal',
        loadComponent: () => import('./features/publico/home.page').then((m) => m.HomePage),
      },
      {
        path: 'imoveis',
        title: 'Imóveis | Imob+',
        loadComponent: () => import('./features/publico/imoveis.page').then((m) => m.ImoveisPage),
      },
      {
        path: 'comprar',
        title: 'Imóveis à venda | Imob+',
        data: { finalidade: 'VENDA' },
        loadComponent: () => import('./features/publico/imoveis.page').then((m) => m.ImoveisPage),
      },
      {
        path: 'alugar',
        title: 'Imóveis para alugar | Imob+',
        data: { finalidade: 'ALUGUEL' },
        loadComponent: () => import('./features/publico/imoveis.page').then((m) => m.ImoveisPage),
      },
      {
        path: 'imoveis/:id',
        title: 'Detalhes do imóvel | Imob+',
        loadComponent: () =>
          import('./features/publico/imovel-detalhe.page').then((m) => m.ImovelDetalhePage),
      },
      {
        path: 'sobre',
        title: 'Sobre nós | Imob+',
        loadComponent: () => import('./features/publico/sobre.page').then((m) => m.SobrePage),
      },
      {
        path: 'contato',
        title: 'Contato | Imob+',
        loadComponent: () => import('./features/publico/contato.page').then((m) => m.ContatoPage),
      },
      {
        path: 'login',
        title: 'Entrar | Imob+',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
      },
      {
        path: 'cadastro',
        title: 'Criar conta | Imob+',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/cadastro.page').then((m) => m.CadastroPage),
      },
      {
        path: 'cadastro/:tipo',
        title: 'Criar conta | Imob+',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/cadastro.page').then((m) => m.CadastroPage),
      },
      {
        path: 'recuperar-senha',
        title: 'Recuperar senha | Imob+',
        loadComponent: () =>
          import('./features/auth/recuperar-senha.page').then((m) => m.RecuperarSenhaPage),
      },
      {
        path: 'redefinir-senha',
        title: 'Redefinir senha | Imob+',
        loadComponent: () =>
          import('./features/auth/redefinir-senha.page').then((m) => m.RedefinirSenhaPage),
      },
      {
        path: 'ativar-conta',
        title: 'Ativar conta | Imob+',
        loadComponent: () =>
          import('./features/auth/ativar-conta.page').then((m) => m.AtivarContaPage),
      },
      {
        path: 'acesso-negado',
        title: 'Acesso negado | Imob+',
        loadComponent: () =>
          import('./features/auth/acesso-negado.page').then((m) => m.AcessoNegadoPage),
      },
    ],
  },

  {
    path: 'cliente',
    ...area('CLIENTE'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Painel | Imob+',
        loadComponent: () =>
          import('./features/cliente/dashboard.page').then((m) => m.ClienteDashboardPage),
      },
      {
        path: 'compativeis',
        title: 'Imóveis compatíveis | Imob+',
        loadComponent: () =>
          import('./features/cliente/compativeis.page').then((m) => m.CompativeisPage),
      },
      {
        path: 'favoritos',
        title: 'Favoritos | Imob+',
        loadComponent: () =>
          import('./features/cliente/favoritos.page').then((m) => m.FavoritosPage),
      },
      { path: 'visitas', title: 'Minhas visitas | Imob+', loadComponent: comum.visitas },
      { path: 'propostas', title: 'Minhas propostas | Imob+', loadComponent: comum.propostas },
      {
        path: 'negociacoes',
        title: 'Minhas negociações | Imob+',
        loadComponent: comum.negociacoes,
      },
      { path: 'contratos', title: 'Meus contratos | Imob+', loadComponent: comum.contratos },
      { path: 'mensagens', title: 'Mensagens | Imob+', loadComponent: comum.mensagens },
      {
        path: 'preferencias',
        title: 'Preferências | Imob+',
        loadComponent: () =>
          import('./features/cliente/preferencias.page').then((m) => m.PreferenciasPage),
      },
      { path: 'notificacoes', title: 'Notificações | Imob+', loadComponent: comum.notificacoes },
      { path: 'perfil', title: 'Meu perfil | Imob+', loadComponent: comum.perfil },
    ],
  },
  {
    path: 'proprietario',
    ...area('PROPRIETARIO'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Painel | Imob+',
        loadComponent: () =>
          import('./features/proprietario/dashboard.page').then((m) => m.ProprietarioDashboardPage),
      },
      {
        path: 'imoveis',
        title: 'Meus imóveis | Imob+',
        loadComponent: () =>
          import('./features/proprietario/meus-imoveis.page').then((m) => m.MeusImoveisPage),
      },
      {
        path: 'imoveis/novo',
        title: 'Cadastrar imóvel | Imob+',
        loadComponent: () =>
          import('./features/proprietario/imovel-form.page').then((m) => m.ImovelFormPage),
      },
      {
        path: 'imoveis/:id/editar',
        title: 'Editar imóvel | Imob+',
        loadComponent: () =>
          import('./features/proprietario/imovel-form.page').then((m) => m.ImovelFormPage),
      },
      { path: 'visitas', title: 'Visitas | Imob+', loadComponent: comum.visitas },
      { path: 'propostas', title: 'Propostas | Imob+', loadComponent: comum.propostas },
      { path: 'negociacoes', title: 'Negociações | Imob+', loadComponent: comum.negociacoes },
      { path: 'contratos', title: 'Contratos | Imob+', loadComponent: comum.contratos },
      { path: 'mensagens', title: 'Mensagens | Imob+', loadComponent: comum.mensagens },
      { path: 'notificacoes', title: 'Notificações | Imob+', loadComponent: comum.notificacoes },
      { path: 'perfil', title: 'Meu perfil | Imob+', loadComponent: comum.perfil },
    ],
  },
  {
    path: 'corretor',
    ...area('CORRETOR'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Painel | Imob+',
        loadComponent: () =>
          import('./features/corretor/dashboard.page').then((m) => m.CorretorDashboardPage),
      },
      {
        path: 'clientes',
        title: 'Clientes | Imob+',
        loadComponent: () =>
          import('./features/corretor/clientes.page').then((m) => m.ClientesPage),
      },
      {
        path: 'clientes/:id',
        title: 'Cliente | Imob+',
        loadComponent: () =>
          import('./features/corretor/cliente-detalhe.page').then((m) => m.ClienteDetalhePage),
      },
      {
        path: 'imoveis',
        title: 'Imóveis | Imob+',
        loadComponent: () =>
          import('./features/corretor/imoveis-corretor.page').then((m) => m.ImoveisCorretorPage),
      },
      { path: 'agenda', title: 'Agenda | Imob+', loadComponent: comum.visitas },
      { path: 'propostas', title: 'Propostas | Imob+', loadComponent: comum.propostas },
      { path: 'negociacoes', title: 'Negociações | Imob+', loadComponent: comum.negociacoes },
      { path: 'contratos', title: 'Contratos | Imob+', loadComponent: comum.contratos },
      { path: 'mensagens', title: 'Mensagens | Imob+', loadComponent: comum.mensagens },
      {
        path: 'relatorios',
        title: 'Relatórios | Imob+',
        loadComponent: () =>
          import('./features/corretor/relatorios-corretor.page').then(
            (m) => m.RelatoriosCorretorPage,
          ),
      },
      { path: 'notificacoes', title: 'Notificações | Imob+', loadComponent: comum.notificacoes },
      { path: 'perfil', title: 'Meu perfil | Imob+', loadComponent: comum.perfil },
    ],
  },
  {
    path: 'admin',
    ...area('ADMIN'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Painel | Imob+',
        loadComponent: () =>
          import('./features/admin/dashboard.page').then((m) => m.AdminDashboardPage),
      },
      {
        path: 'usuarios',
        title: 'Usuários | Imob+',
        loadComponent: () => import('./features/admin/usuarios.page').then((m) => m.UsuariosPage),
      },
      {
        path: 'imoveis',
        title: 'Aprovação de imóveis | Imob+',
        loadComponent: () =>
          import('./features/admin/imoveis-admin.page').then((m) => m.ImoveisAdminPage),
      },
      {
        path: 'tipos-imoveis',
        title: 'Tipos e características | Imob+',
        loadComponent: () =>
          import('./features/admin/catalogo-admin.page').then((m) => m.CatalogoAdminPage),
      },
      { path: 'visitas', title: 'Visitas | Imob+', loadComponent: comum.visitas },
      { path: 'propostas', title: 'Propostas | Imob+', loadComponent: comum.propostas },
      { path: 'negociacoes', title: 'Negociações | Imob+', loadComponent: comum.negociacoes },
      { path: 'contratos', title: 'Contratos | Imob+', loadComponent: comum.contratos },
      {
        path: 'relatorios',
        title: 'Relatórios | Imob+',
        loadComponent: () =>
          import('./features/admin/relatorios.page').then((m) => m.RelatoriosPage),
      },
      {
        path: 'auditoria',
        title: 'Auditoria | Imob+',
        loadComponent: () => import('./features/admin/auditoria.page').then((m) => m.AuditoriaPage),
      },
      { path: 'notificacoes', title: 'Notificações | Imob+', loadComponent: comum.notificacoes },
      { path: 'perfil', title: 'Meu perfil | Imob+', loadComponent: comum.perfil },
    ],
  },

  {
    path: '**',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        title: 'Página não encontrada | Imob+',
        loadComponent: () =>
          import('./features/auth/nao-encontrada.page').then((m) => m.NaoEncontradaPage),
      },
    ],
  },
];
