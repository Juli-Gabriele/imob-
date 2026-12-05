import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { NegociacaoService } from '../../core/services/negocio.service';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { Negociacao, Papel } from '../../shared/models';
import { NegociacoesPage } from './negociacoes.page';

/** Botões de WhatsApp na aba Negociações: cada perfil vê só o destinatário da sua relação. */
describe('NegociacoesPage (WhatsApp)', () => {
  const negociacao: Negociacao = {
    id: 7,
    imovelId: 3,
    imovelTitulo: 'Casa com quintal',
    clienteId: 10,
    clienteNome: 'Clara',
    proprietarioId: 20,
    proprietarioNome: 'Pedro',
    corretorId: 30,
    corretorNome: 'Caio',
    tipo: 'ALUGUEL',
    etapa: 'VISITA',
    status: 'EM_ANDAMENTO',
    inicio: '2026-11-01T10:00:00-03:00',
  };
  let whatsapp: jasmine.SpyObj<WhatsappService>;
  let negociacoes: jasmine.SpyObj<NegociacaoService>;

  async function renderizar(id: number, papel: Papel): Promise<HTMLElement> {
    whatsapp = jasmine.createSpyObj<WhatsappService>('WhatsappService', ['conversar']);
    whatsapp.conversar.and.resolveTo();
    negociacoes = jasmine.createSpyObj<NegociacaoService>('NegociacaoService', ['listar', 'contatos']);
    negociacoes.listar.and.returnValue(of({ content: [negociacao], page: 0, size: 50, totalElements: 1, totalPages: 1 }));
    negociacoes.contatos.and.returnValue(of([]));
    const usuario = signal({ id, papeis: [papel] });
    TestBed.configureTestingModule({
      imports: [NegociacoesPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: WhatsappService, useValue: whatsapp },
        { provide: NegociacaoService, useValue: negociacoes },
        { provide: AuthService, useValue: { usuario, tem: (p: Papel) => p === papel, papelPrincipal: () => papel } },
      ],
    });
    const fixture = TestBed.createComponent(NegociacoesPage);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const botoes = (el: HTMLElement) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-label$="pelo WhatsApp"]')).map((b) => b.textContent!.trim());

  it('cliente conversa com o corretor', async () => {
    const el = await renderizar(10, 'CLIENTE');
    expect(botoes(el)).toEqual(['Conversar com corretor']);
    el.querySelector<HTMLButtonElement>('button[aria-label$="pelo WhatsApp"]')!.click();
    expect(negociacoes.contatos).toHaveBeenCalledWith(7);
    expect(whatsapp.conversar.calls.mostRecent().args[1]).toBe('CORRETOR');
  });

  it('corretor responsável conversa com cliente e proprietário', async () => {
    const el = await renderizar(30, 'CORRETOR');
    expect(botoes(el)).toEqual(['Conversar com cliente', 'Conversar com proprietário']);
    el.querySelectorAll<HTMLButtonElement>('button[aria-label$="pelo WhatsApp"]')[1].click();
    expect(whatsapp.conversar.calls.mostRecent().args[1]).toBe('PROPRIETARIO');
  });

  it('proprietário conversa com o corretor', async () => {
    expect(botoes(await renderizar(20, 'PROPRIETARIO'))).toEqual(['Conversar com corretor']);
  });

  it('admin e quem não é parte não veem botões de WhatsApp', async () => {
    expect(botoes(await renderizar(1, 'ADMIN'))).toEqual([]);
  });
});
