import { Pipe, PipeTransform } from '@angular/core';

const FORMATO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

@Pipe({ name: 'area' })
export class AreaPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || Number.isNaN(valor)) {
      return '—';
    }
    return `${FORMATO.format(valor)} m²`;
  }
}
