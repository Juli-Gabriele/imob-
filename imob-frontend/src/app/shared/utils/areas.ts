import { Papel } from '../models';

export const BASE_AREA: Readonly<Record<Papel, string>> = {
  CLIENTE: '/cliente',
  PROPRIETARIO: '/proprietario',
  CORRETOR: '/corretor',
  ADMIN: '/admin',
};

/** Link interno do recurso de uma notificação, dentro da área do usuário. */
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
  if (tipo === 'negociacao' && (tipoNotificacao?.startsWith('CONTRATO') || papel === 'CLIENTE')) {
    return { link: `${base}/contratos`, query: id ? { negociacao: id } : undefined };
  }
  switch (tipo) {
    case 'visita':
      return { link: papel === 'CORRETOR' ? `${base}/agenda` : `${base}/visitas` };
    case 'proposta':
      return { link: `${base}/propostas` };
    case 'negociacao':
      return { link: `${base}/negociacoes` };
    case 'conversa':
      return papel === 'CLIENTE' || papel === 'CORRETOR' ? { link: `${base}/mensagens`, query: id ? { conversa: id } : undefined } : null;
    case 'imovel':
      return { link: papel === 'PROPRIETARIO' || papel === 'ADMIN' ? `${base}/imoveis` : `/imoveis/${id}` };
    default:
      return null;
  }
}
