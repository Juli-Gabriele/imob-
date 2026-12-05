import { Injectable, computed, signal } from '@angular/core';

/**
 * Contador de requisições em andamento. O `loadingInterceptor` incrementa e
 * decrementa; a barra de progresso global lê `carregando`.
 */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendentes = signal(0);
  readonly carregando = computed(() => this.pendentes() > 0);

  iniciar(): void {
    this.pendentes.update((n) => n + 1);
  }

  finalizar(): void {
    this.pendentes.update((n) => Math.max(0, n - 1));
  }
}
