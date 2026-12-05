import { Pipe, PipeTransform } from '@angular/core';

const FORMATO = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const FORMATO_INTEIRO = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

/** Formata valores em reais: `1500` → `R$ 1.500,00` (ou `R$ 1.500` com `semCentavos`). */
@Pipe({ name: 'moedaBrl' })
export class MoedaBrlPipe implements PipeTransform {
  transform(valor: number | null | undefined, semCentavos = false): string {
    if (valor === null || valor === undefined || Number.isNaN(valor)) {
      return '—';
    }
    return (semCentavos ? FORMATO_INTEIRO : FORMATO).format(valor);
  }
}
