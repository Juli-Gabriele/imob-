/**
 * Rótulos em português e tom visual de cada status, usados pelo `status-badge`
 * e pelo pipe `statusLabel`.
 */
export type TomStatus = 'neutro' | 'info' | 'sucesso' | 'alerta' | 'perigo';

export interface RotuloStatus {
  label: string;
  tom: TomStatus;
}

const ROTULOS_STATUS: Readonly<Record<string, RotuloStatus>> = {
  // Contratos e análises
  AGUARDANDO_ASSINATURAS: { label: 'Aguardando assinaturas', tom: 'alerta' },
  ASSINADO: { label: 'Assinado', tom: 'sucesso' },
  CANCELADO: { label: 'Cancelado', tom: 'perigo' },
  REPROVADO: { label: 'Reprovado', tom: 'perigo' },
  // Conta
  PENDENTE_ATIVACAO: { label: 'Pendente de ativação', tom: 'alerta' },
  ATIVA: { label: 'Ativa', tom: 'sucesso' },
  INATIVA: { label: 'Inativa', tom: 'neutro' },
  BLOQUEADA: { label: 'Bloqueada', tom: 'perigo' },
  ANONIMIZADA: { label: 'Anonimizada', tom: 'neutro' },
  // Aprovação
  RASCUNHO: { label: 'Rascunho', tom: 'neutro' },
  PENDENTE: { label: 'Em análise', tom: 'alerta' },
  APROVADO: { label: 'Aprovado', tom: 'sucesso' },
  REJEITADO: { label: 'Rejeitado', tom: 'perigo' },
  RETIRADO: { label: 'Retirado', tom: 'neutro' },
  // Disponibilidade
  DISPONIVEL: { label: 'Disponível', tom: 'sucesso' },
  EM_NEGOCIACAO: { label: 'Em negociação', tom: 'info' },
  VENDIDO: { label: 'Vendido', tom: 'neutro' },
  ALUGADO: { label: 'Alugado', tom: 'neutro' },
  INDISPONIVEL: { label: 'Indisponível', tom: 'alerta' },
  // Visita
  SOLICITADA: { label: 'Solicitada', tom: 'alerta' },
  CONFIRMADA: { label: 'Confirmada', tom: 'sucesso' },
  REAGENDAMENTO_SOLICITADO: { label: 'Reagendamento solicitado', tom: 'alerta' },
  CANCELADA: { label: 'Cancelada', tom: 'perigo' },
  CONCLUIDA: { label: 'Concluída', tom: 'sucesso' },
  NAO_REALIZADA: { label: 'Não realizada', tom: 'neutro' },
  // Proposta
  ENVIADA: { label: 'Enviada', tom: 'info' },
  EM_ANALISE: { label: 'Em análise', tom: 'alerta' },
  ACEITA: { label: 'Aceita', tom: 'sucesso' },
  REJEITADA: { label: 'Rejeitada', tom: 'perigo' },
  CONTRAPROPOSTA: { label: 'Contraproposta', tom: 'info' },
  RETIRADA: { label: 'Retirada', tom: 'neutro' },
  EXPIRADA: { label: 'Expirada', tom: 'neutro' },
  SUSPENSA: { label: 'Suspensa', tom: 'alerta' },
  ENCERRADA: { label: 'Encerrada', tom: 'neutro' },
  // Negociação
  EM_ANDAMENTO: { label: 'Em andamento', tom: 'info' },
  APRESENTACAO_IMOVEIS: { label: 'Apresentação de imóveis', tom: 'neutro' },
  VISITA: { label: 'Visita', tom: 'neutro' },
  PROPOSTA: { label: 'Proposta', tom: 'neutro' },
  NEGOCIACAO_CONDICOES: { label: 'Negociação de condições', tom: 'info' },
  DOCUMENTACAO: { label: 'Documentação', tom: 'info' },
  // Atendimento e conversa
  ATIVO: { label: 'Ativo', tom: 'sucesso' },
  ENCERRADO: { label: 'Encerrado', tom: 'neutro' },
  ABERTA: { label: 'Aberta', tom: 'sucesso' },
  ARQUIVADA: { label: 'Arquivada', tom: 'neutro' },
  // Papéis e outros
  CLIENTE: { label: 'Cliente', tom: 'neutro' },
  PROPRIETARIO: { label: 'Proprietário', tom: 'neutro' },
  CORRETOR: { label: 'Corretor', tom: 'neutro' },
  ADMIN: { label: 'Administrador', tom: 'neutro' },
  VERIFICADO: { label: 'Verificado', tom: 'sucesso' },
  NAO_VERIFICADO: { label: 'Não verificado', tom: 'alerta' },
  VENDA: { label: 'Venda', tom: 'neutro' },
  ALUGUEL: { label: 'Aluguel', tom: 'neutro' },
  COMPRA: { label: 'Compra', tom: 'neutro' },
  AMBAS: { label: 'Compra e aluguel', tom: 'neutro' },
};

export function rotuloStatus(status: string | null | undefined): RotuloStatus {
  if (!status) {
    return { label: '—', tom: 'neutro' };
  }
  return ROTULOS_STATUS[status] ?? { label: status.replaceAll('_', ' ').toLowerCase(), tom: 'neutro' };
}
