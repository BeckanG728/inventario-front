import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { SessionStore } from '../../auth/session-store';
import { API_BASE_URL } from '../api-config';
import { OperacionesApi } from './operaciones-api';

describe('OperacionesApi', () => {
  it('reutiliza la clave al reintentar y crea otra después de confirmar', fakeAsync(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: SessionStore, useValue: { userId: () => 1 } }
      ]
    });
    const api = TestBed.inject(OperacionesApi);
    const requests = TestBed.inject(HttpTestingController);
    const cuerpo = { productoId: 8, cantidadFisica: 2, justificacion: 'Conteo físico' };
    const ruta = '/api/movimientos/ajuste';

    api.registrarAjuste(cuerpo).subscribe({ error: () => {} });
    tick();
    const inicial = requests.expectOne(ruta);
    const clave = inicial.request.headers.get('Idempotency-Key');
    expect(clave).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    const longitudHuella = globalThis.crypto?.subtle ? 64 : 8;
    const almacen = Object.keys(localStorage).find(k => k.startsWith('idempotencia:'));
    expect(almacen).toMatch(new RegExp(`^idempotencia:[\\da-f]{${longitudHuella}}$`));
    inicial.error(new ProgressEvent('error'));

    api.registrarAjuste({ ...cuerpo }).subscribe();
    tick();
    const reintento = requests.expectOne(ruta);
    expect(reintento.request.headers.get('Idempotency-Key')).toBe(clave);
    reintento.flush({});

    api.registrarAjuste(cuerpo).subscribe();
    tick();
    const nuevaOperacion = requests.expectOne(ruta);
    expect(nuevaOperacion.request.headers.get('Idempotency-Key')).not.toBe(clave);
    nuevaOperacion.flush({});
    requests.verify();
  }));
});
