import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ContatoWhatsapp,
  Dossie,
  EmitirContratoRequest,
  EtapaNegociacao,
  HorarioLivre,
  Negociacao,
  NegociacaoDetalhe,
  Page,
  ParteContrato,
  Proposta,
  PropostaDetalhe,
  PropostaRequest,
  SolicitarVisitaRequest,
  StatusAnalise,
  StatusNegociacao,
  StatusProposta,
  StatusVisita,
  TipoAnalise,
  TipoProposta,
  Visita,
} from '../../shared/models';
import { ApiClient } from '../http/api.client';

export interface FiltroVisitas {
  propertyId?: number;
  status?: StatusVisita;
  desde?: string;
  ate?: string;
  pendentes?: boolean;
  page?: number;
  size?: number;
}

/** Visitas (seção 11.8). O backend devolve só o que o perfil logado pode ver. */
@Injectable({ providedIn: 'root' })
export class VisitaService {
  private readonly api = inject(ApiClient);

  listar(filtro: FiltroVisitas = {}): Observable<Page<Visita>> {
    return this.api.get<Page<Visita>>('/visits', { size: 20, sort: 'inicioSolicitado,asc', ...filtro });
  }

  solicitar(req: SolicitarVisitaRequest): Observable<Visita> {
    return this.api.post<Visita>('/visits', req);
  }

  horariosLivres(imovelId: number, data: string): Observable<HorarioLivre[]> {
    return this.api.get<HorarioLivre[]>(`/properties/${imovelId}/available-slots`, { date: data });
  }

  confirmar(id: number): Observable<Visita> {
    return this.api.patch<Visita>(`/visits/${id}/confirm`);
  }

  reagendar(id: number, inicio: string, motivo?: string): Observable<Visita> {
    return this.api.patch<Visita>(`/visits/${id}/reschedule`, { inicio, motivo });
  }

  cancelar(id: number, motivo: string): Observable<Visita> {
    return this.api.patch<Visita>(`/visits/${id}/cancel`, { motivo });
  }

  registrarResultado(id: number, realizada: boolean, resultado: string): Observable<Visita> {
    return this.api.patch<Visita>(`/visits/${id}/result`, { realizada, resultado });
  }
}

/** Propostas e contrapropostas (seção 11.9). */
@Injectable({ providedIn: 'root' })
export class PropostaService {
  private readonly api = inject(ApiClient);

  listar(filtro: { propertyId?: number; status?: StatusProposta; page?: number; size?: number } = {}): Observable<Page<Proposta>> {
    return this.api.get<Page<Proposta>>('/proposals', { size: 20, ...filtro });
  }

  detalhe(id: number): Observable<PropostaDetalhe> {
    return this.api.get<PropostaDetalhe>(`/proposals/${id}`);
  }

  enviar(req: PropostaRequest): Observable<Proposta> {
    return this.api.post<Proposta>('/proposals', req);
  }

  encaminhar(id: number): Observable<Proposta> {
    return this.api.patch<Proposta>(`/proposals/${id}/forward`);
  }

  aceitar(id: number, justificativa?: string): Observable<Proposta> {
    return this.api.patch<Proposta>(`/proposals/${id}/accept`, { justificativa });
  }

  rejeitar(id: number, justificativa?: string): Observable<Proposta> {
    return this.api.patch<Proposta>(`/proposals/${id}/reject`, { justificativa });
  }

  contrapropor(id: number, req: { valor: number; condicoes?: string; validadeDias?: number }): Observable<Proposta> {
    return this.api.post<Proposta>(`/proposals/${id}/counter`, req);
  }

  retirar(id: number): Observable<Proposta> {
    return this.api.patch<Proposta>(`/proposals/${id}/withdraw`);
  }
}

/** Negociações (seção 11.10). */
@Injectable({ providedIn: 'root' })
export class NegociacaoService {
  private readonly api = inject(ApiClient);

  listar(filtro: { status?: StatusNegociacao; page?: number; size?: number } = {}): Observable<Page<Negociacao>> {
    return this.api.get<Page<Negociacao>>('/negotiations', { size: 20, ...filtro });
  }

  detalhe(id: number): Observable<NegociacaoDetalhe> {
    return this.api.get<NegociacaoDetalhe>(`/negotiations/${id}`);
  }

  /** WhatsApp das outras partes, conforme o papel do usuário logado na negociação. */
  contatos(id: number): Observable<ContatoWhatsapp[]> {
    return this.api.get<ContatoWhatsapp[]>(`/negotiations/${id}/contacts`);
  }

  criar(req: { atendimentoId: number; propertyId: number; tipo: TipoProposta; observacao?: string }): Observable<Negociacao> {
    return this.api.post<Negociacao>('/negotiations', req);
  }

  mudarEtapa(id: number, etapa: EtapaNegociacao, observacao: string): Observable<Negociacao> {
    return this.api.patch<Negociacao>(`/negotiations/${id}/stage`, { etapa, observacao });
  }

  observacao(id: number, observacao: string): Observable<void> {
    return this.api.post<void>(`/negotiations/${id}/notes`, { observacao });
  }

  concluir(id: number, valorFinal: number, observacao?: string): Observable<Negociacao> {
    return this.api.patch<Negociacao>(`/negotiations/${id}/complete`, { valorFinal, observacao });
  }

  cancelar(id: number, motivo: string): Observable<Negociacao> {
    return this.api.patch<Negociacao>(`/negotiations/${id}/cancel`, { motivo });
  }
}

/** Análise de documentos, emissão e assinatura do contrato. */
@Injectable({ providedIn: 'root' })
export class ContratoService {
  private readonly api = inject(ApiClient);

  listar(filtro: { status?: StatusNegociacao; page?: number; size?: number } = {}): Observable<Page<Dossie>> {
    return this.api.get<Page<Dossie>>('/contracts', { size: 50, ...filtro });
  }

  dossie(negociacaoId: number): Observable<Dossie> {
    return this.api.get<Dossie>(`/negotiations/${negociacaoId}/contract`);
  }

  analisar(negociacaoId: number, tipo: TipoAnalise, status: StatusAnalise, observacao?: string): Observable<Dossie> {
    return this.api.put<Dossie>(`/negotiations/${negociacaoId}/analyses/${tipo}`, { status, observacao });
  }

  emitir(negociacaoId: number, req: EmitirContratoRequest): Observable<Dossie> {
    return this.api.post<Dossie>(`/negotiations/${negociacaoId}/contract`, req);
  }

  assinar(negociacaoId: number, parte: ParteContrato): Observable<Dossie> {
    return this.api.patch<Dossie>(`/negotiations/${negociacaoId}/contract/sign`, { parte });
  }

  cancelar(negociacaoId: number, motivo: string): Observable<Dossie> {
    return this.api.patch<Dossie>(`/negotiations/${negociacaoId}/contract/cancel`, { motivo });
  }
}
