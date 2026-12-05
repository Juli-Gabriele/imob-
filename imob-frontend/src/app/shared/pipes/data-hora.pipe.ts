import { Pipe, PipeTransform } from '@angular/core';

export type FormatoDataHora = 'data' | 'hora' | 'dataHora' | 'relativo';

const ZONA = 'America/Sao_Paulo';
const FORMATOS: Record<Exclude<FormatoDataHora, 'relativo'>, Intl.DateTimeFormat> = {
  data: new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: ZONA }),
  hora: new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short', timeZone: ZONA }),
  dataHora: new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: ZONA,
  }),
};
const RELATIVO = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

/**
 * Datas ISO-8601 da API no fuso de São Paulo:
 * `data` → 12/10/2026 · `hora` → 14:00 · `dataHora` → 12/10/2026, 14:00 · `relativo` → há 5 minutos.
 */
@Pipe({ name: 'dataHora' })
export class DataHoraPipe implements PipeTransform {
  transform(
    valor: string | Date | null | undefined,
    formato: FormatoDataHora = 'dataHora',
  ): string {
    if (!valor) {
      return '—';
    }
    const data = valor instanceof Date ? valor : new Date(valor);
    if (Number.isNaN(data.getTime())) {
      return '—';
    }
    if (formato === 'relativo') {
      return relativo(data);
    }
    return FORMATOS[formato].format(data);
  }
}

function relativo(data: Date): string {
  const segundos = Math.round((data.getTime() - Date.now()) / 1000);
  const abs = Math.abs(segundos);
  if (abs < 60) {
    return RELATIVO.format(segundos, 'second');
  }
  if (abs < 3600) {
    return RELATIVO.format(Math.round(segundos / 60), 'minute');
  }
  if (abs < 86400) {
    return RELATIVO.format(Math.round(segundos / 3600), 'hour');
  }
  if (abs < 2592000) {
    return RELATIVO.format(Math.round(segundos / 86400), 'day');
  }
  return FORMATOS.data.format(data);
}
