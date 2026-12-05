import { Pipe, PipeTransform } from '@angular/core';

import { rotuloStatus } from '../models/status-labels';

@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    return rotuloStatus(status).label;
  }
}
