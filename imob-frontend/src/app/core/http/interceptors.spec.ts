import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { NotificationToastService } from '../services/notification-toast.service';
import { ApiClient } from './api.client';
import { errorInterceptor } from './interceptors';

describe('errorInterceptor', () => {
  let api: ApiClient;
  let http: HttpTestingController;
  let router: jasmine.SpyObj<Router>;
  let toast: jasmine.SpyObj<NotificationToastService>;

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    toast = jasmine.createSpyObj<NotificationToastService>('NotificationToastService', [
      'erro',
      'alerta',
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: NotificationToastService, useValue: toast },
      ],
    });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function responder403(segundoPlano: boolean): void {
    api.get('/notifications/unread-count', {}, segundoPlano).subscribe({ error: () => undefined });
    http.expectOne(() => true).flush(null, { status: 403, statusText: 'Forbidden' });
  }

  it('leva a /acesso-negado num 403 de navegação', () => {
    responder403(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/acesso-negado');
  });

  it('não tira o usuário da tela num 403 em segundo plano', () => {
    responder403(true);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(toast.erro).not.toHaveBeenCalled();
  });
});
