import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { ImagePlus, LucideAngularModule, Star, Trash2 } from 'lucide-angular';

export interface ArquivoSelecionado {
  id: number;
  arquivo: File;
  previewUrl: string;
  capa: boolean;
}

/**
 * Upload múltiplo de imagens com pré-visualização, remoção e escolha da capa.
 * A validação aqui é só conveniência: o backend confere o tipo pelo conteúdo.
 */
@Component({
  selector: 'app-file-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  templateUrl: './file-upload.component.html',
  styleUrl: './file-upload.component.css',
})
export class FileUploadComponent {
  readonly inputId = input('upload-imagens');
  readonly maxArquivos = input(20);
  readonly tamanhoMaxMb = input(5);
  readonly aceitos = input<string[]>(['image/jpeg', 'image/png', 'image/webp']);
  /** Quantos arquivos já existem (ex.: imagens já enviadas), para respeitar o limite. */
  readonly jaExistentes = input(0);
  readonly arquivosChange = output<ArquivoSelecionado[]>();

  protected readonly arquivos = signal<ArquivoSelecionado[]>([]);
  protected readonly erros = signal<string[]>([]);
  protected readonly arrastando = signal(false);
  protected readonly icones = { ImagePlus, Star, Trash2 };
  protected readonly restantes = computed(() => this.maxArquivos() - this.jaExistentes() - this.arquivos().length);
  protected readonly accept = computed(() => this.aceitos().join(','));

  private proximoId = 1;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.arquivos().forEach((a) => URL.revokeObjectURL(a.previewUrl)));
  }

  protected aoSelecionar(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.adicionar(Array.from(input.files ?? []));
    input.value = '';
  }

  protected aoSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(false);
    this.adicionar(Array.from(evento.dataTransfer?.files ?? []));
  }

  protected aoArrastar(evento: DragEvent, ativo: boolean): void {
    evento.preventDefault();
    this.arrastando.set(ativo);
  }

  protected remover(id: number): void {
    const removido = this.arquivos().find((a) => a.id === id);
    if (removido) {
      URL.revokeObjectURL(removido.previewUrl);
    }
    const restantes = this.arquivos().filter((a) => a.id !== id);
    if (removido?.capa && restantes.length && this.jaExistentes() === 0) {
      restantes[0] = { ...restantes[0], capa: true };
    }
    this.publicar(restantes);
  }

  protected definirCapa(id: number): void {
    this.publicar(this.arquivos().map((a) => ({ ...a, capa: a.id === id })));
  }

  private adicionar(novos: File[]): void {
    const erros: string[] = [];
    const aceitos: ArquivoSelecionado[] = [];
    const limiteBytes = this.tamanhoMaxMb() * 1024 * 1024;
    for (const arquivo of novos) {
      if (this.restantes() - aceitos.length <= 0) {
        erros.push(`Limite de ${this.maxArquivos()} imagens atingido.`);
        break;
      }
      if (!this.aceitos().includes(arquivo.type)) {
        erros.push(`${arquivo.name}: formato não aceito (use JPEG, PNG ou WebP).`);
        continue;
      }
      if (arquivo.size > limiteBytes) {
        erros.push(`${arquivo.name}: passa de ${this.tamanhoMaxMb()} MB.`);
        continue;
      }
      aceitos.push({ id: this.proximoId++, arquivo, previewUrl: URL.createObjectURL(arquivo), capa: false });
    }
    this.erros.set(erros);
    const lista = [...this.arquivos(), ...aceitos];
    if (lista.length && this.jaExistentes() === 0 && !lista.some((a) => a.capa)) {
      lista[0] = { ...lista[0], capa: true };
    }
    this.publicar(lista);
  }

  private publicar(lista: ArquivoSelecionado[]): void {
    this.arquivos.set(lista);
    this.arquivosChange.emit(lista);
  }
}
