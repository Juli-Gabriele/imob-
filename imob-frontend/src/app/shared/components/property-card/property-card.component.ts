import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BedDouble, Car, Heart, LucideAngularModule, MapPin, Ruler } from 'lucide-angular';

import { ImovelResumo } from '../../models';
import { AreaPipe } from '../../pipes/area.pipe';
import { MoedaBrlPipe } from '../../pipes/moeda-brl.pipe';
import { ButtonComponent } from '../button/button.component';
import { FotoPipe } from '../../pipes/foto.pipe';

@Component({
  selector: 'app-property-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    FotoPipe,
    RouterLink,
    LucideAngularModule,
    MoedaBrlPipe,
    AreaPipe,
    ButtonComponent,
  ],
  templateUrl: './property-card.component.html',
  styleUrl: './property-card.component.css',
})
export class PropertyCardComponent {
  readonly imovel = input.required<ImovelResumo>();
  readonly favorito = input(false);
  readonly mostrarFavoritar = input(true);
  /** Selo opcional sobre a foto (ex.: "92% compatível"). */
  readonly selo = input<string>('');
  readonly favoritar = output<ImovelResumo>();

  protected readonly icones = { BedDouble, Car, Heart, MapPin, Ruler };

  protected readonly link = computed(() => ['/imoveis', this.imovel().id]);
  protected readonly local = computed(() => {
    const i = this.imovel();
    return `${i.bairro}, ${i.cidade} - ${i.uf}`;
  });
  protected readonly finalidades = computed(() => {
    const i = this.imovel();
    return [i.venda ? 'Venda' : null, i.aluguel ? 'Aluguel' : null].filter(
      (f): f is string => f !== null,
    );
  });

  protected aoFavoritar(evento: Event): void {
    evento.stopPropagation();
    this.favoritar.emit(this.imovel());
  }
}
