import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type VarianteSkeleton = 'texto' | 'bloco' | 'card' | 'linha-tabela';

@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status" aria-live="polite" class="skeleton" [class]="variante()">
      <span class="sr-only">Carregando…</span>
      @switch (variante()) {
        @case ('card') {
          <div class="sk sk-imagem"></div>
          <div class="sk-corpo">
            <div class="sk sk-linha" style="width: 70%"></div>
            <div class="sk sk-linha" style="width: 45%"></div>
            <div class="sk sk-linha" style="width: 55%"></div>
          </div>
        }
        @case ('bloco') {
          <div class="sk" [style.height.px]="altura()"></div>
        }
        @default {
          @for (largura of larguras(); track $index) {
            <div class="sk sk-linha" [style.width.%]="largura"></div>
          }
        }
      }
    </div>
  `,
  styles: `
    .skeleton {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }
    .card {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      overflow: hidden;
      gap: 0;
    }
    .sk-corpo {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding: var(--space-4);
    }
    .sk {
      border-radius: 6px;
      background: linear-gradient(90deg, #eef1f5 25%, #f7f8fa 37%, #eef1f5 63%);
      background-size: 400% 100%;
      animation: brilho 1.4s ease infinite;
    }
    .sk-linha {
      height: 14px;
    }
    .sk-imagem {
      height: 180px;
      border-radius: 0;
    }
    .linha-tabela .sk-linha {
      height: 36px;
    }
    @keyframes brilho {
      0% {
        background-position: 100% 50%;
      }
      100% {
        background-position: 0 50%;
      }
    }
  `,
})
export class SkeletonComponent {
  readonly variante = input<VarianteSkeleton>('texto');
  readonly linhas = input(3);
  readonly altura = input(120);

  protected readonly larguras = computed(() =>
    Array.from({ length: this.linhas() }, (_, i) =>
      i === this.linhas() - 1 && this.linhas() > 1 ? 60 : 100,
    ),
  );
}
