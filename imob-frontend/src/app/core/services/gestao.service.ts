import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Atendimento,
  ClienteAtendido,
  Conta,
  CriarUsuarioAdminRequest,
  EditarContaRequest,
  ItemCatalogo,
  MudarStatusRequest,
  Page,
  Papel,
  StatusConta,
  TrocarEmailRequest,
  TrocarSenhaRequest,
  UsuarioResumo,
  Verificacao,
} from '../../shared/models';
import { ApiClient } from '../http/api.client';

@Injectable({ providedIn: 'root' })
export class ContaService {
  private readonly api = inject(ApiClient);

  me(): Observable<Conta> {
    return this.api.get<Conta>('/users/me');
  }

  editar(req: EditarContaRequest): Observable<Conta> {
    return this.api.patch<Conta>('/users/me', req);
  }

  trocarEmail(req: TrocarEmailRequest): Observable<Conta> {
    return this.api.patch<Conta>('/users/me/email', req);
  }

  trocarSenha(req: TrocarSenhaRequest): Observable<void> {
    return this.api.patch<void>('/users/me/password', req);
  }
}

interface LeadRequest {
  email: string;
  nome: string;
  cpf?: string;
  telefone?: string;
  dataNascimento?: string;
  observacoes?: string;
}

@Injectable({ providedIn: 'root' })
export class CorretorService {
  private readonly api = inject(ApiClient);

  clientes(pagina: { page?: number; size?: number } = {}): Observable<Page<ClienteAtendido>> {
    return this.api.get<Page<ClienteAtendido>>('/brokers/me/clients', {
      page: pagina.page ?? 0,
      size: pagina.size ?? 20,
    });
  }

  cadastrarLead(req: LeadRequest): Observable<ClienteAtendido> {
    return this.api.post<ClienteAtendido>('/brokers/me/clients', req);
  }

  cliente(id: number): Observable<ClienteAtendido> {
    return this.api.get<ClienteAtendido>(`/brokers/me/clients/${id}`);
  }

  atendimentos(
    filtro: { semCorretor?: boolean; page?: number; size?: number } = {},
  ): Observable<Page<Atendimento>> {
    return this.api.get<Page<Atendimento>>('/attendances', { size: 50, ...filtro });
  }

  atualizarAtendimento(
    id: number,
    req: { observacoes?: string; encerrar?: boolean },
  ): Observable<Atendimento> {
    return this.api.patch<Atendimento>(`/attendances/${id}`, req);
  }

  indicadores(): Observable<Record<string, unknown>> {
    return this.api.get<Record<string, unknown>>('/brokers/me/stats');
  }
}

export interface RegistroAuditoria {
  id: number;
  autorId?: number;
  acao: string;
  entidade: string;
  entidadeId?: number;
  dadosJson?: string;
  ip?: string;
  data: string;
}

export type TipoRelatorio =
  'properties' | 'clients' | 'visits' | 'proposals' | 'negotiations' | 'brokers';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiClient);

  usuarios(
    filtro: {
      papel?: Papel;
      status?: StatusConta;
      email?: string;
      page?: number;
      size?: number;
    } = {},
  ): Observable<Page<UsuarioResumo>> {
    return this.api.get<Page<UsuarioResumo>>('/admin/users', { size: 20, ...filtro });
  }

  usuario(id: number): Observable<Conta> {
    return this.api.get<Conta>(`/admin/users/${id}`);
  }

  criarUsuario(req: CriarUsuarioAdminRequest): Observable<Conta> {
    return this.api.post<Conta>('/admin/users', req);
  }

  mudarStatus(id: number, req: MudarStatusRequest): Observable<Conta> {
    return this.api.patch<Conta>(`/admin/users/${id}/status`, req);
  }

  verificarProprietario(id: number, verificacao: Verificacao): Observable<unknown> {
    return this.api.patch<unknown>(`/admin/owners/${id}/verification`, { verificacao });
  }

  tipos(): Observable<ItemCatalogo[]> {
    return this.api.get<ItemCatalogo[]>('/admin/property-types');
  }

  salvarTipo(item: { id?: number; nome: string; ativo: boolean }): Observable<ItemCatalogo> {
    return item.id
      ? this.api.patch<ItemCatalogo>(`/admin/property-types/${item.id}`, item)
      : this.api.post<ItemCatalogo>('/admin/property-types', item);
  }

  caracteristicas(): Observable<ItemCatalogo[]> {
    return this.api.get<ItemCatalogo[]>('/admin/features');
  }

  salvarCaracteristica(item: {
    id?: number;
    nome: string;
    ativo: boolean;
  }): Observable<ItemCatalogo> {
    return item.id
      ? this.api.patch<ItemCatalogo>(`/admin/features/${item.id}`, item)
      : this.api.post<ItemCatalogo>('/admin/features', item);
  }

  relatorio(tipo: TipoRelatorio, inicio: string, fim: string): Observable<Record<string, unknown>> {
    return this.api.get<Record<string, unknown>>(`/admin/reports/${tipo}`, { inicio, fim });
  }

  auditoria(
    filtro: {
      entidade?: string;
      acao?: string;
      inicio?: string;
      fim?: string;
      page?: number;
      size?: number;
    } = {},
  ): Observable<Page<RegistroAuditoria>> {
    return this.api.get<Page<RegistroAuditoria>>('/admin/audit', { size: 20, ...filtro });
  }
}
