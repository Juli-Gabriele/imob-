import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { ChevronLeft, ChevronRight, Expand, LucideAngularModule } from 'lucide-angular';

import { ModalComponent } from '../modal/modal.component';
import { FotoPipe } from '../../pipes/foto.pipe';

export interface ImagemGaleria {
  url: string;
  alt: string;
}

@Component({
  selector: 'app-image-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, FotoPipe, LucideAngularModule, ModalComponent],
  template: `
    @if (imagens().length) {
      <div class="galeria" (keydown.arrowleft)="anterior()" (keydown.arrowright)="proxima()">
        <div class="principal">
          <img [src]="atual().url | foto | async" [alt]="atual().alt" width="960" height="640" />
          <button
            type="button"
            class="ampliar"
            (click)="ampliada.set(true)"
            aria-label="Ver foto ampliada"
          >
            <lucide-icon [img]="icones.Expand" [size]="18" aria-hidden="true" />
          </button>
          @if (imagens().length > 1) {
            <button
              type="button"
              class="seta esquerda"
              (click)="anterior()"
              aria-label="Foto anterior"
            >
              <lucide-icon [img]="icones.ChevronLeft" [size]="22" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="seta direita"
              (click)="proxima()"
              aria-label="Próxima foto"
            >
              <lucide-icon [img]="icones.ChevronRight" [size]="22" aria-hidden="true" />
            </button>
            <span class="contador" aria-live="polite"
              >{{ indice() + 1 }} / {{ imagens().length }}</span
            >
          }
        </div>
        @if (imagens().length > 1) {
          <ul class="miniaturas" aria-label="Miniaturas">
            @for (img of imagens(); track img.url; let i = $index) {
              <li>
                <button
                  type="button"
                  class="mini"
                  [class.ativa]="i === indice()"
                  [attr.aria-current]="i === indice() ? 'true' : null"
                  [attr.aria-label]="'Mostrar foto ' + (i + 1)"
                  (click)="indice.set(i)"
                >
                  <img
                    [src]="img.url | foto | async"
                    alt=""
                    loading="lazy"
                    width="120"
                    height="80"
                  />
                </button>
              </li>
            }
          </ul>
        }
      </div>

      <app-modal
        [titulo]="'Foto ' + (indice() + 1) + ' de ' + imagens().length"
        tamanho="lg"
        [(aberto)]="ampliada"
      >
        <div class="ampliada" (keydown.arrowleft)="anterior()" (keydown.arrowright)="proxima()">
          <img [src]="atual().url | foto | async" [alt]="atual().alt" />
          @if (imagens().length > 1) {
            <div class="navegar">
              <button
                type="button"
                class="seta-modal"
                (click)="anterior()"
                aria-label="Foto anterior"
              >
                <lucide-icon [img]="icones.ChevronLeft" [size]="22" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="seta-modal"
                (click)="proxima()"
                aria-label="Próxima foto"
              >
                <lucide-icon [img]="icones.ChevronRight" [size]="22" aria-hidden="true" />
              </button>
            </div>
          }
        </div>
      </app-modal>
    } @else {
      <div class="vazia">Sem fotos disponíveis.</div>
    }
  `,
  styles: `
    .principal {
      position: relative;
      overflow: hidden;
      border-radius: var(--radius-card);
      background: var(--color-light);
      aspect-ratio: 3 / 2;
    }
    .principal img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .ampliar,
    .seta {
      position: absolute;
      display: inline-flex;
      padding: var(--space-2);
      border: none;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      color: var(--color-navy);
      cursor: pointer;
    }
    .ampliar {
      top: var(--space-3);
      right: var(--space-3);
    }
    .seta {
      top: 50%;
      transform: translateY(-50%);
    }
    .esquerda {
      left: var(--space-3);
    }
    .direita {
      right: var(--space-3);
    }
    .contador {
      position: absolute;
      bottom: var(--space-3);
      right: var(--space-3);
      padding: 2px var(--space-2);
      border-radius: var(--radius-pill);
      background: rgba(11, 31, 68, 0.75);
      color: var(--color-on-dark);
      font-size: var(--font-size-xs);
    }
    .miniaturas {
      display: flex;
      gap: var(--space-2);
      margin: var(--space-3) 0 0;
      padding: 0 0 var(--space-1);
      list-style: none;
      overflow-x: auto;
    }
    .mini {
      padding: 0;
      border: 2px solid transparent;
      border-radius: var(--radius-field);
      overflow: hidden;
      cursor: pointer;
      background: none;
      opacity: 0.75;
    }
    .mini.ativa {
      border-color: var(--color-primary);
      opacity: 1;
    }
    .mini img {
      width: 96px;
      height: 64px;
      object-fit: cover;
    }
    .ampliada img {
      width: 100%;
      max-height: 70dvh;
      object-fit: contain;
      border-radius: var(--radius-field);
    }
    .navegar {
      display: flex;
      justify-content: center;
      gap: var(--space-4);
      margin-top: var(--space-3);
    }
    .seta-modal {
      display: inline-flex;
      padding: var(--space-2);
      border: 1px solid var(--color-border);
      border-radius: 50%;
      background: var(--color-bg);
      cursor: pointer;
    }
    .vazia {
      display: grid;
      place-items: center;
      aspect-ratio: 3 / 2;
      border-radius: var(--radius-card);
      background: var(--color-light);
      color: var(--color-muted);
    }
  `,
})
export class ImageGalleryComponent {
  readonly imagens = input.required<ImagemGaleria[]>();

  protected readonly indice = signal(0);
  protected readonly ampliada = signal(false);
  protected readonly icones = { ChevronLeft, ChevronRight, Expand };
  protected readonly atual = computed(
    () => this.imagens()[Math.min(this.indice(), this.imagens().length - 1)],
  );

  protected anterior(): void {
    const total = this.imagens().length;
    this.indice.update((i) => (i - 1 + total) % total);
  }

  protected proxima(): void {
    const total = this.imagens().length;
    this.indice.update((i) => (i + 1) % total);
  }
}
