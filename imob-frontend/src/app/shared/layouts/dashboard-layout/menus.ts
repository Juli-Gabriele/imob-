import {
  Bell,
  Building2,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  FileSignature,
  FileText,
  Handshake,
  Heart,
  LayoutDashboard,
  LucideIconData,
  MessageSquare,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Tags,
  UserRound,
  Users,
} from 'lucide-angular';

import { Papel } from '../../models';

export interface ItemMenu {
  label: string;
  link: string;
  icone: LucideIconData;
}

/** Menu lateral de cada perfil (seção 9). O backend valida toda permissão; o menu é só navegação. */
export const MENUS: Readonly<Record<Papel, ItemMenu[]>> = {
  CLIENTE: [
    { label: 'Dashboard', link: '/cliente/dashboard', icone: LayoutDashboard },
    { label: 'Compatíveis', link: '/cliente/compativeis', icone: Sparkles },
    { label: 'Favoritos', link: '/cliente/favoritos', icone: Heart },
    { label: 'Visitas', link: '/cliente/visitas', icone: CalendarDays },
    { label: 'Propostas', link: '/cliente/propostas', icone: FileText },
    { label: 'Negociações', link: '/cliente/negociacoes', icone: Handshake },
    { label: 'Contratos', link: '/cliente/contratos', icone: FileSignature },
    { label: 'Mensagens', link: '/cliente/mensagens', icone: MessageSquare },
    { label: 'Preferências', link: '/cliente/preferencias', icone: SlidersHorizontal },
    { label: 'Notificações', link: '/cliente/notificacoes', icone: Bell },
    { label: 'Meu perfil', link: '/cliente/perfil', icone: UserRound },
  ],
  PROPRIETARIO: [
    { label: 'Dashboard', link: '/proprietario/dashboard', icone: LayoutDashboard },
    { label: 'Meus imóveis', link: '/proprietario/imoveis', icone: Building2 },
    { label: 'Visitas', link: '/proprietario/visitas', icone: CalendarDays },
    { label: 'Propostas', link: '/proprietario/propostas', icone: FileText },
    { label: 'Negociações', link: '/proprietario/negociacoes', icone: Handshake },
    { label: 'Contratos', link: '/proprietario/contratos', icone: FileSignature },
    { label: 'Mensagens', link: '/proprietario/mensagens', icone: MessageSquare },
    { label: 'Notificações', link: '/proprietario/notificacoes', icone: Bell },
    { label: 'Meu perfil', link: '/proprietario/perfil', icone: UserRound },
  ],
  CORRETOR: [
    { label: 'Dashboard', link: '/corretor/dashboard', icone: LayoutDashboard },
    { label: 'Clientes', link: '/corretor/clientes', icone: Users },
    { label: 'Imóveis', link: '/corretor/imoveis', icone: Building2 },
    { label: 'Agenda', link: '/corretor/agenda', icone: CalendarDays },
    { label: 'Propostas', link: '/corretor/propostas', icone: FileText },
    { label: 'Negociações', link: '/corretor/negociacoes', icone: Handshake },
    { label: 'Contratos', link: '/corretor/contratos', icone: FileSignature },
    { label: 'Mensagens', link: '/corretor/mensagens', icone: MessageSquare },
    { label: 'Relatórios', link: '/corretor/relatorios', icone: ChartColumn },
    { label: 'Notificações', link: '/corretor/notificacoes', icone: Bell },
  ],
  ADMIN: [
    { label: 'Dashboard', link: '/admin/dashboard', icone: LayoutDashboard },
    { label: 'Usuários', link: '/admin/usuarios', icone: Users },
    { label: 'Imóveis', link: '/admin/imoveis', icone: Building2 },
    { label: 'Tipos e características', link: '/admin/tipos-imoveis', icone: Tags },
    { label: 'Visitas', link: '/admin/visitas', icone: CalendarDays },
    { label: 'Propostas', link: '/admin/propostas', icone: FileText },
    { label: 'Negociações', link: '/admin/negociacoes', icone: Handshake },
    { label: 'Contratos', link: '/admin/contratos', icone: FileSignature },
    { label: 'Relatórios', link: '/admin/relatorios', icone: ClipboardList },
    { label: 'Auditoria', link: '/admin/auditoria', icone: ScrollText },
  ],
};

export const TITULOS_PAPEL: Readonly<Record<Papel, string>> = {
  CLIENTE: 'Área do cliente',
  PROPRIETARIO: 'Área do proprietário',
  CORRETOR: 'Área do corretor',
  ADMIN: 'Administração',
};
