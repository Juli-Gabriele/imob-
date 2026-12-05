import { Pipe, PipeTransform } from '@angular/core';

import { rotuloStatus } from '../models/status-labels';

/** Rótulo em português de um status ou enum: `EM_ANALISE` → `Em análise`. */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    return rotuloStatus(status).label;
  }
}
