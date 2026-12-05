import { Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { carga } from './carga';

describe('carga', () => {
  it('mudar o parâmetro e chamar recarregar() faz uma requisição só, com o parâmetro novo', () => {
    const chamadas: number[] = [];
    const id = signal(1);
    const c = runInInjectionContext(TestBed.inject(Injector), () =>
      carga(
        (p: number) => {
          chamadas.push(p);
          return of(p * 10);
        },
        () => id(),
      ),
    );
    TestBed.tick();
    expect(chamadas).toEqual([1]);

    id.set(2);
    c.recarregar();
    TestBed.tick();
    expect(chamadas).toEqual([1, 2]);
    expect(c.valor()).toBe(20);

    // Mesmo parâmetro: recarregar() busca de novo.
    c.recarregar();
    TestBed.tick();
    expect(chamadas).toEqual([1, 2, 2]);
  });
});
