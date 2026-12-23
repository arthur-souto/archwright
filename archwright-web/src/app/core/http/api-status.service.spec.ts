import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiStatus, GIVE_UP_AFTER_MS, SLOW_AFTER_MS } from './api-status.service';

describe('ApiStatus', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('começa verificando e fica conectada quando o /health responde', () => {
    const status = TestBed.inject(ApiStatus);

    expect(status.state()).toBe('checking');
    http.expectOne('/health').flush({ status: 'UP' });

    expect(status.state()).toBe('online');
    expect(status.online()).toBe(true);
  });

  it('se demorar, mostra "preparando" sem desistir, e conecta quando responder', () => {
    const status = TestBed.inject(ApiStatus);
    const request = http.expectOne('/health');

    vi.advanceTimersByTime(SLOW_AFTER_MS);
    expect(status.state()).toBe('starting');
    expect(status.busy()).toBe(true);

    request.flush({ status: 'UP' });
    expect(status.state()).toBe('online');
  });

  it('erro de rede ou resposta de erro deixa a API indisponível', () => {
    const status = TestBed.inject(ApiStatus);

    http.expectOne('/health').flush('x', { status: 503, statusText: 'Service Unavailable' });

    expect(status.state()).toBe('offline');
  });

  it('desiste depois do tempo limite', () => {
    const status = TestBed.inject(ApiStatus);
    http.expectOne('/health');

    vi.advanceTimersByTime(GIVE_UP_AFTER_MS + 1);

    expect(status.state()).toBe('offline');
  });

  it('verificar de novo cancela o pedido anterior e faz outro', () => {
    const status = TestBed.inject(ApiStatus);
    const first = http.expectOne('/health');
    first.flush('x', { status: 500, statusText: 'Erro' });
    expect(status.state()).toBe('offline');

    status.recheck();
    expect(status.state()).toBe('checking');
    http.expectOne('/health').flush({ status: 'UP' });

    expect(status.state()).toBe('online');
  });
});
