import { Papel } from '../models';

export const BASE_AREA: Readonly<Record<Papel, string>> = {
  CLIENTE: '/cliente',
  PROPRIETARIO: '/proprietario',
  CORRETOR: '/corretor',
  ADMIN: '/admin',
};

export function linkDoRecurso(
  papel: Papel | null,
  tipo?: string,
  id?: number,
  tipoNotificacao?: string,
): { link: string; query?: Record<string, number> } | null {
  if (!papel || !tipo) {
    return null;
  }
  const base = BASE_AREA[papel];
  // Contratos ficam só com o corretor; o admin não acompanha visitas, propostas nem negociações.
  if (tipo === 'negociacao' && papel === 'CORRETOR' && tipoNotificacao?.startsWith('CONTRATO')) {
    return { link: `${base}/contratos`, query: id ? { negociacao: id } : undefined };
  }
  if (papel === 'ADMIN' && (tipo === 'visita' || tipo === 'proposta' || tipo === 'negociacao')) {
    return null;
  }
  switch (tipo) {
    case 'visita':
      return { link: papel === 'CORRETOR' ? `${base}/agenda` : `${base}/visitas` };
    case 'proposta':
      return { link: `${base}/propostas` };
    case 'negociacao':
      return { link: `${base}/negociacoes` };
    case 'conversa':
      return papel === 'CLIENTE' || papel === 'CORRETOR'
        ? { link: `${base}/mensagens`, query: id ? { conversa: id } : undefined }
        : null;
    case 'imovel':
      return {
        link: papel === 'PROPRIETARIO' || papel === 'ADMIN' ? `${base}/imoveis` : `/imoveis/${id}`,
      };
    default:
      return null;
  }
}
