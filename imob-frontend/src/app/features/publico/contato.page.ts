import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Clock, LucideAngularModule, Mail, MapPin, Phone } from 'lucide-angular';

import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { telefoneValidator } from '../../shared/validators/validators';

const EMAIL_CONTATO = 'juligabriele30@gmail.com';

@Component({
  selector: 'app-contato-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    LucideAngularModule,
    ButtonComponent,
    FormFieldComponent,
    PageHeaderComponent,
  ],
  template: `
    <div class="topo">
      <div class="container">
        <app-page-header
          titulo="Fale com a gente"
          subtitulo="Tire dúvidas, peça ajuda com um anúncio ou fale com um corretor."
          [migalhas]="[{ label: 'Início', link: '/' }, { label: 'Contato' }]"
        />
      </div>
    </div>
    <div class="container corpo">
      <ul class="canais">
        @for (c of canais; track c.titulo) {
          <li class="card canal">
            <span class="icone"
              ><lucide-icon [img]="c.icone" [size]="22" aria-hidden="true"
            /></span>
            <div>
              <strong>{{ c.titulo }}</strong>
              <p class="muted">{{ c.texto }}</p>
            </div>
          </li>
        }
      </ul>

      <form
        class="card stack"
        [formGroup]="form"
        (ngSubmit)="enviar()"
        aria-labelledby="titulo-form"
      >
        <h2 id="titulo-form">Envie uma mensagem</h2>
        @if (enviado()) {
          <p class="sucesso" role="status">
            Abrimos o seu e-mail com a mensagem pronta. Depois de enviar, respondemos em até 1 dia
            útil.
          </p>
        }
        <div class="grid grid--2">
          <app-form-field
            label="Nome"
            fieldId="ct-nome"
            [control]="form.controls.nome"
            [obrigatorio]="true"
          >
            <input id="ct-nome" class="input" formControlName="nome" autocomplete="name" />
          </app-form-field>
          <app-form-field
            label="E-mail"
            fieldId="ct-email"
            [control]="form.controls.email"
            [obrigatorio]="true"
          >
            <input
              id="ct-email"
              class="input"
              type="email"
              formControlName="email"
              autocomplete="email"
            />
          </app-form-field>
          <app-form-field label="Telefone" fieldId="ct-tel" [control]="form.controls.telefone">
            <input
              id="ct-tel"
              class="input"
              type="tel"
              formControlName="telefone"
              autocomplete="tel"
              placeholder="(11) 99999-9999"
            />
          </app-form-field>
          <app-form-field label="Assunto" fieldId="ct-assunto">
            <select id="ct-assunto" class="native-select" formControlName="assunto">
              @for (a of assuntos; track a) {
                <option [value]="a">{{ a }}</option>
              }
            </select>
          </app-form-field>
        </div>
        <app-form-field
          label="Mensagem"
          fieldId="ct-msg"
          [control]="form.controls.mensagem"
          [obrigatorio]="true"
        >
          <textarea
            id="ct-msg"
            class="textarea"
            rows="5"
            formControlName="mensagem"
            maxlength="2000"
          ></textarea>
        </app-form-field>
        <div><button appButton type="submit">Enviar mensagem</button></div>
      </form>
    </div>
  `,
  styles: `
    .topo {
      background: var(--color-light);
      padding: var(--space-5) 0;
    }
    .corpo {
      display: grid;
      gap: var(--space-5);
      padding-top: var(--space-6);
      padding-bottom: var(--space-7);
    }
    @media (min-width: 1024px) {
      .corpo {
        grid-template-columns: 340px 1fr;
        align-items: start;
      }
    }
    .canais {
      display: grid;
      gap: var(--space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .canal {
      display: flex;
      gap: var(--space-3);
      align-items: center;
    }
    .canal p {
      margin: 0;
      font-size: var(--font-size-sm);
    }
    .icone {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      flex-shrink: 0;
      border-radius: var(--radius-field);
      background: var(--color-primary-soft);
      color: var(--color-primary);
    }
    h2 {
      margin: 0;
      color: var(--color-navy);
    }
    .sucesso {
      margin: 0;
      padding: var(--space-3);
      border-radius: var(--radius-field);
      background: var(--color-success-soft);
      color: var(--color-success);
      font-weight: 600;
    }
  `,
})
export class ContatoPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly document = inject(DOCUMENT);
  protected readonly enviado = signal(false);
  protected readonly assuntos = [
    'Quero comprar ou alugar',
    'Quero anunciar meu imóvel',
    'Dúvida sobre minha conta',
    'Outro assunto',
  ];
  protected readonly canais = [
    { icone: Phone, titulo: '(34) 99128-9645', texto: 'Telefone e WhatsApp' },
    { icone: Mail, titulo: EMAIL_CONTATO, texto: 'Respondemos em até 1 dia útil' },
    { icone: MapPin, titulo: 'Patrocínio - MG', texto: 'Atendimento na cidade e região' },
    { icone: Clock, titulo: 'Seg. a sáb., 8h às 18h', texto: 'Horário de atendimento' },
  ];
  protected readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    telefone: ['', telefoneValidator],
    assunto: [this.assuntos[0]],
    mensagem: ['', [Validators.required, Validators.minLength(10)]],
  });

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // O backend não tem endpoint de contato: a mensagem segue pelo e-mail do próprio usuário,
    // em vez de a tela dizer que enviou algo que não foi a lugar nenhum.
    const v = this.form.getRawValue();
    const corpo = `${v.mensagem}\n\n${v.nome}\n${v.email}${v.telefone ? '\n' + v.telefone : ''}`;
    this.document.location.href = `mailto:${EMAIL_CONTATO}?subject=${encodeURIComponent(v.assunto)}&body=${encodeURIComponent(corpo)}`;
    this.enviado.set(true);
    this.form.reset();
  }
}
