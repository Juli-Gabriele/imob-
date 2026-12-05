/** Funções puras de validação de documentos, as mesmas regras do backend. */

export function somenteDigitos(valor: string | null | undefined): string {
  return (valor ?? '').replace(/\D/g, '');
}

export function cpfValido(valor: string | null | undefined): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }
  const digito = (tamanho: number): number => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) {
      soma += Number(cpf[i]) * (tamanho + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

export function cnpjValido(valor: string | null | undefined): boolean {
  const cnpj = somenteDigitos(valor);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) {
    return false;
  }
  const digito = (pesos: number[]): number => {
    const soma = pesos.reduce((acc, peso, i) => acc + Number(cnpj[i]) * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito([5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digito([6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

/** Telefone brasileiro com DDD: 10 (fixo) ou 11 dígitos (celular, começando com 9). */
export function telefoneValido(valor: string | null | undefined): boolean {
  const tel = somenteDigitos(valor);
  if (tel.length === 10) {
    return /^[1-9]{2}[2-8]\d{7}$/.test(tel);
  }
  return tel.length === 11 && /^[1-9]{2}9\d{8}$/.test(tel);
}

export function cepValido(valor: string | null | undefined): boolean {
  return somenteDigitos(valor).length === 8;
}

/** Mínimo de 8 caracteres, com letra e número (seção 2.1). */
export function senhaForte(valor: string | null | undefined): boolean {
  const senha = valor ?? '';
  return senha.length >= 8 && senha.length <= 72 && /[A-Za-zÀ-ÿ]/.test(senha) && /\d/.test(senha);
}
