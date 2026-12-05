import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { cepValido, cnpjValido, cpfValido, senhaForte, telefoneValido } from './documentos';

/**
 * Validadores reutilizáveis para Reactive Forms. Valor vazio é aceito: combine com
 * `Validators.required` quando o campo for obrigatório.
 */
function vazio(valor: unknown): boolean {
  return valor === null || valor === undefined || valor === '';
}

export const cpfValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  vazio(control.value) || cpfValido(String(control.value)) ? null : { cpf: true };

export const cnpjValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  vazio(control.value) || cnpjValido(String(control.value)) ? null : { cnpj: true };

export const telefoneValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  vazio(control.value) || telefoneValido(String(control.value)) ? null : { telefone: true };

export const cepValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  vazio(control.value) || cepValido(String(control.value)) ? null : { cep: true };

export const senhaForteValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  vazio(control.value) || senhaForte(String(control.value)) ? null : { senhaFraca: true };

/**
 * Validador de grupo: confere se os dois campos têm o mesmo valor e marca o erro
 * `senhasDiferentes` no campo de confirmação.
 */
export function confirmarSenhaValidator(campoSenha = 'senha', campoConfirmacao = 'confirmacao'): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const senha = grupo.get(campoSenha);
    const confirmacao = grupo.get(campoConfirmacao);
    if (!senha || !confirmacao) {
      return null;
    }
    const diferentes = !vazio(confirmacao.value) && senha.value !== confirmacao.value;
    const erros = { ...(confirmacao.errors ?? {}) };
    if (diferentes) {
      erros['senhasDiferentes'] = true;
    } else {
      delete erros['senhasDiferentes'];
    }
    confirmacao.setErrors(Object.keys(erros).length ? erros : null);
    return diferentes ? { senhasDiferentes: true } : null;
  };
}

/** Mensagens padrão em português para os erros dos validadores. */
const MENSAGENS_ERRO: Readonly<Record<string, (erro: unknown) => string>> = {
  required: () => 'Campo obrigatório.',
  requiredTrue: () => 'É preciso marcar esta opção.',
  email: () => 'Informe um e-mail válido.',
  minlength: (e) => `Mínimo de ${(e as { requiredLength: number }).requiredLength} caracteres.`,
  maxlength: (e) => `Máximo de ${(e as { requiredLength: number }).requiredLength} caracteres.`,
  min: (e) => `O valor mínimo é ${(e as { min: number }).min}.`,
  max: (e) => `O valor máximo é ${(e as { max: number }).max}.`,
  pattern: () => 'Formato inválido.',
  cpf: () => 'CPF inválido.',
  cnpj: () => 'CNPJ inválido.',
  telefone: () => 'Telefone inválido. Use DDD + número.',
  cep: () => 'CEP deve ter 8 dígitos.',
  senhaFraca: () => 'A senha deve ter no mínimo 8 caracteres, com letra e número.',
  senhasDiferentes: () => 'As senhas não conferem.',
  servidor: (e) => String(e),
};

export function mensagemErro(chave: string, valor: unknown): string {
  return MENSAGENS_ERRO[chave]?.(valor) ?? 'Valor inválido.';
}
