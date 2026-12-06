import { Papel, StatusConta, TipoPessoa, Verificacao } from './enums';

export interface ClientePerfil {
  nome: string;
  cpf?: string;
  telefone?: string;
  dataNascimento?: string;
  fotoUrl?: string;
}

export interface ProprietarioPerfil {
  tipoPessoa: TipoPessoa;
  nomeRazao: string;
  cpf?: string;
  cnpj?: string;
  telefone?: string;
  enderecoContato?: string;
  verificacao: Verificacao;
}

export interface CorretorPerfil {
  nome: string;
  cpf: string;
  telefone?: string;
  creci: string;
  creciUf: string;
  disponivel: boolean;
}

export interface Conta {
  id: number;
  email: string;
  nome?: string;
  status: StatusConta;
  papeis: Papel[];
  cliente?: ClientePerfil;
  proprietario?: ProprietarioPerfil;
  corretor?: CorretorPerfil;
  criadoEm?: string;
}

/** Linha das listagens administrativas, com CPF mascarado. */
export interface UsuarioResumo {
  id: number;
  email: string;
  nome?: string;
  status: StatusConta;
  papeis: Papel[];
  cpfMascarado?: string;
  criadoEm?: string;
}

export interface PerfilClienteRequest {
  nome: string;
  cpf?: string;
  telefone?: string;
  dataNascimento?: string;
  fotoUrl?: string;
}

export interface PerfilProprietarioRequest {
  tipoPessoa: TipoPessoa;
  nomeRazao: string;
  cpf?: string;
  cnpj?: string;
  telefone?: string;
  enderecoContato?: string;
}

export interface PerfilCorretorRequest {
  nome: string;
  cpf: string;
  telefone?: string;
  creci: string;
  creciUf: string;
}

export interface RegistroRequest {
  papel: Extract<Papel, 'CLIENTE' | 'PROPRIETARIO' | 'CORRETOR'>;
  email: string;
  senha: string;
  aceiteTermos: boolean;
  cliente?: PerfilClienteRequest;
  proprietario?: PerfilProprietarioRequest;
  corretor?: PerfilCorretorRequest;
}

export interface LoginRequest {
  email: string;
  senha: string;
}

/** Resposta de login e refresh. O refresh token vai só em cookie HttpOnly. */
export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  conta: Conta;
}

export interface EditarContaRequest {
  nome?: string;
  cliente?: PerfilClienteRequest;
  proprietario?: { nomeRazao: string; telefone?: string; enderecoContato?: string };
  corretor?: { telefone?: string; disponivel?: boolean };
}

export interface TrocarEmailRequest {
  novoEmail: string;
  senhaAtual: string;
}

export interface TrocarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

export interface RedefinirSenhaRequest {
  token: string;
  novaSenha: string;
}

export interface AtivarContaRequest {
  token: string;
  senha: string;
  aceiteTermos: boolean;
}

export interface CriarUsuarioAdminRequest {
  papel: Extract<Papel, 'CORRETOR' | 'ADMIN'>;
  email: string;
  senha: string;
  nome?: string;
  corretor?: PerfilCorretorRequest;
}

export interface MudarStatusRequest {
  status: StatusConta;
  motivo?: string;
}
