import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ContatoWhatsapp } from '../../shared/models';
import { NotificationToastService } from './notification-toast.service';
import { WhatsappService } from './whatsapp.service';

describe('WhatsappService', () => {
  let servico: WhatsappService;
  let toast: jasmine.SpyObj<NotificationToastService>;
  let abrir: jasmine.Spy;

  const corretor = (c: Partial<ContatoWhatsapp>): ContatoWhatsapp => ({
    papel: 'CORRETOR',
    nome: 'Caio',
    situacao: 'DISPONIVEL',
    ...c,
  });

  beforeEach(() => {
    toast = jasmine.createSpyObj<NotificationToastService>('NotificationToastService', [
      'alerta',
      'erro',
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: NotificationToastService, useValue: toast }],
    });
    servico = TestBed.inject(WhatsappService);
    abrir = spyOn(window, 'open').and.returnValue({ opener: window } as unknown as Window);
  });

  it('abre o link wa.me do papel pedido', async () => {
    const link = 'https://wa.me/5511988887777?text=Ol%C3%A1';
    await servico.conversar(
      of([corretor({ papel: 'CLIENTE', link: 'https://wa.me/552100000000' }), corretor({ link })]),
      'CORRETOR',
    );
    expect(abrir).toHaveBeenCalledOnceWith(link, '_blank');
  });

  it('sem telefone cadastrado avisa e não abre link', async () => {
    await servico.conversar(of(corretor({ situacao: 'SEM_TELEFONE' })), 'CORRETOR');
    expect(abrir).not.toHaveBeenCalled();
    expect(toast.alerta.calls.mostRecent().args[0]).toContain('não tem telefone cadastrado');
  });

  it('telefone inválido avisa e não abre link', async () => {
    await servico.conversar(of(corretor({ situacao: 'TELEFONE_INVALIDO' })), 'CORRETOR');
    expect(abrir).not.toHaveBeenCalled();
    expect(toast.alerta.calls.mostRecent().args[0]).toContain('inválido');
  });

  it('sem corretor associado avisa', async () => {
    await servico.conversar(
      of({ papel: 'CORRETOR', situacao: 'NAO_ASSOCIADO' } as ContatoWhatsapp),
      'CORRETOR',
    );
    expect(abrir).not.toHaveBeenCalled();
    expect(toast.alerta.calls.mostRecent().args[0]).toContain('responsável associado');
  });

  it('não abre link que não seja do wa.me', async () => {
    await servico.conversar(of(corretor({ link: 'https://exemplo.com' })), 'CORRETOR');
    expect(abrir).not.toHaveBeenCalled();
    expect(toast.alerta).toHaveBeenCalled();
  });

  it('erro da API (ex.: 404 sem permissão) mostra a mensagem do backend', async () => {
    const erro = new HttpErrorResponse({
      status: 404,
      error: { status: 404, detail: 'Negociação não encontrada.' },
    });
    await servico.conversar(
      throwError(() => erro),
      'CORRETOR',
    );
    expect(abrir).not.toHaveBeenCalled();
    expect(toast.erro).toHaveBeenCalledWith('Negociação não encontrada.');
  });
});
