import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import type { ProjectRequest } from '../domain/api.model';
import { ApiError } from './api-failure';
import {
  MAX_BUSY_RETRIES,
  ProjectApi,
  STARTING_BUDGET_MS,
  STARTING_RETRY_MS,
} from './project-api.service';

const REQUEST: ProjectRequest = {
  artifactId: 'pedido-api',
  groupId: 'com.acme',
  basePackage: '',
  description: '',
  architectureStyle: 'HEXAGONAL_LAYERED',
  modules: [],
  bootVersion: '4.2.1',
  javaVersion: '25',
  kit: 'NONE',
  dependencies: ['web'],
  extras: [],
  fitnessFunctions: true,
  bannerText: '',
};

const PREVIEW = {
  files: [],
  dependencies: [],
  fitnessRules: [],
  warnings: [],
  banner: '',
  bannerHiddenByJsonLogs: false,
};

describe('ProjectApi', () => {
  let http: HttpTestingController;
  let api: ProjectApi;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(ProjectApi);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function capture<T>(source: Observable<T>): {
    values: T[];
    error: () => ApiError | null;
  } {
    const values: T[] = [];
    let failure: ApiError | null = null;

    source.subscribe({
      next: (value) => values.push(value),
      error: (error: unknown) => {
        failure = error instanceof ApiError ? error : null;
      },
    });

    return { values, error: () => failure };
  }

  it('o preview manda o pedido e devolve a resposta', () => {
    const result = capture(api.preview(REQUEST));
    const request = http.expectOne('/api/projects/preview');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(REQUEST);
    request.flush(PREVIEW);

    expect(result.values).toEqual([PREVIEW]);
  });

  it('503 espera o Retry-After e tenta de novo, no máximo 3 vezes', () => {
    const result = capture(api.preview(REQUEST));

    for (let attempt = 0; attempt < MAX_BUSY_RETRIES; attempt++) {
      http
        .expectOne('/api/projects/preview')
        .flush(
          { code: 'BUSY' },
          { status: 503, statusText: 'Busy', headers: { 'Retry-After': '2' } },
        );
      http.expectNone('/api/projects/preview');
      vi.advanceTimersByTime(1999);
      http.expectNone('/api/projects/preview');
      vi.advanceTimersByTime(1);
    }

    http
      .expectOne('/api/projects/preview')
      .flush(
        { code: 'BUSY' },
        { status: 503, statusText: 'Busy', headers: { 'Retry-After': '2' } },
      );

    expect(result.values).toEqual([]);
    expect(result.error()?.failure).toEqual({ kind: 'busy', retryAfterSeconds: 2 });
  });

  it('se o 503 passar na segunda tentativa, entrega o resultado', () => {
    const result = capture(api.preview(REQUEST));

    http
      .expectOne('/api/projects/preview')
      .flush(
        { code: 'BUSY' },
        { status: 503, statusText: 'Busy', headers: { 'Retry-After': '1' } },
      );
    vi.advanceTimersByTime(1000);
    http.expectOne('/api/projects/preview').flush(PREVIEW);

    expect(result.values).toEqual([PREVIEW]);
    expect(result.error()).toBeNull();
  });

  it('erro de validação não tenta de novo e traz as violações', () => {
    const result = capture(api.preview(REQUEST));

    http.expectOne('/api/projects/preview').flush(
      {
        code: 'VALIDATION_FAILED',
        violations: [{ code: 'INVALID_GROUP_ID', field: 'groupId', params: {} }],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    http.expectNone('/api/projects/preview');
    expect(result.error()?.failure).toEqual({
      kind: 'validation',
      violations: [{ code: 'INVALID_GROUP_ID', field: 'groupId', params: {} }],
    });
  });

  it('sem rede é falha de rede, e 500 é falha do servidor', () => {
    const offline = capture(api.preview(REQUEST));
    http.expectOne('/api/projects/preview').error(new ProgressEvent('error'));
    expect(offline.error()?.failure).toEqual({ kind: 'network' });

    const broken = capture(api.preview(REQUEST));
    http
      .expectOne('/api/projects/preview')
      .flush({ code: 'INTERNAL_ERROR' }, { status: 500, statusText: 'Erro' });
    expect(broken.error()?.failure).toEqual({ kind: 'server' });
  });

  it('a geração devolve o ZIP com o nome do Content-Disposition', () => {
    const result = capture(api.generate(REQUEST));
    const request = http.expectOne('/api/projects/generate');

    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['zip']), {
      headers: { 'Content-Disposition': 'attachment; filename="pedido-api.zip"' },
    });

    expect(result.values).toHaveLength(1);
    expect(result.values[0]?.filename).toBe('pedido-api.zip');
    expect(result.values[0]?.blob.size).toBe(3);
  });

  it('sem Content-Disposition usa o artifactId', () => {
    const result = capture(api.generate(REQUEST));

    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    expect(result.values[0]?.filename).toBe('pedido-api.zip');
  });

  it('o erro da geração chega como blob e é lido como problem+json', async () => {
    const result = capture(api.generate(REQUEST));
    const body = new Blob(
      [
        JSON.stringify({
          code: 'VALIDATION_FAILED',
          violations: [{ code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} }],
        }),
      ],
      { type: 'application/problem+json' },
    );

    http
      .expectOne('/api/projects/generate')
      .flush(body, { status: 400, statusText: 'Bad Request' });
    await vi.advanceTimersByTimeAsync(0);

    expect(result.error()?.failure).toEqual({
      kind: 'validation',
      violations: [{ code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} }],
    });
  });

  it('a geração também tenta de novo no 503 ocupado', async () => {
    const result = capture(api.generate(REQUEST));

    http.expectOne('/api/projects/generate').flush(new Blob([JSON.stringify({ code: 'BUSY' })]), {
      status: 503,
      statusText: 'Busy',
      headers: { 'Retry-After': '1' },
    });
    await vi.advanceTimersByTimeAsync(1000);
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    expect(result.values).toHaveLength(1);
  });

  describe('API iniciando', () => {
    const STARTING_CASES: readonly [number, string][] = [
      [502, 'Bad Gateway'],
      [503, 'Service Unavailable'],
      [504, 'Gateway Timeout'],
    ];

    for (const [status, statusText] of STARTING_CASES) {
      it(`${String(status)} sem BUSY marca o gerador como em preparo e tenta de novo`, () => {
        const result = capture(api.preview(REQUEST));
        expect(api.preparing()).toBe(false);

        http.expectOne('/api/projects/preview').flush('<html></html>', { status, statusText });
        expect(api.preparing()).toBe(true);
        http.expectNone('/api/projects/preview');

        vi.advanceTimersByTime(STARTING_RETRY_MS - 1);
        http.expectNone('/api/projects/preview');
        vi.advanceTimersByTime(1);
        http.expectOne('/api/projects/preview').flush(PREVIEW);

        expect(result.values).toEqual([PREVIEW]);
        expect(result.error()).toBeNull();
        expect(api.preparing()).toBe(false);
      });
    }

    it('continua tentando por 2 minutos e então desiste com "unavailable"', () => {
      const result = capture(api.preview(REQUEST));
      let attempts = 0;

      for (;;) {
        const pending = http.match('/api/projects/preview');

        if (pending.length === 0) {
          break;
        }

        attempts += 1;
        pending[0]?.flush('', { status: 504, statusText: 'Gateway Timeout' });
        vi.advanceTimersByTime(STARTING_RETRY_MS);
      }

      expect(attempts).toBe(STARTING_BUDGET_MS / STARTING_RETRY_MS + 1);
      expect(result.values).toEqual([]);
      expect(result.error()?.failure).toEqual({ kind: 'unavailable' });
      expect(api.preparing()).toBe(false);
    });

    it('o prazo conta desde o início do pedido, inclusive o tempo que a requisição levou', () => {
      const result = capture(api.preview(REQUEST));

      vi.advanceTimersByTime(STARTING_BUDGET_MS - 1000);
      http.expectOne('/api/projects/preview').flush('', { status: 504, statusText: 'Timeout' });
      vi.advanceTimersByTime(STARTING_RETRY_MS);

      http.expectNone('/api/projects/preview');
      expect(result.error()?.failure).toEqual({ kind: 'unavailable' });
    });

    it('a geração lê o erro em blob, espera o gerador e entrega o ZIP', async () => {
      const result = capture(api.generate(REQUEST));

      http
        .expectOne('/api/projects/generate')
        .flush(new Blob(['<html></html>']), { status: 502, statusText: 'Bad Gateway' });
      await vi.advanceTimersByTimeAsync(0);
      expect(api.preparing()).toBe(true);

      await vi.advanceTimersByTimeAsync(STARTING_RETRY_MS);
      http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

      expect(result.values).toHaveLength(1);
      expect(api.preparing()).toBe(false);
    });

    it('cancelar o pedido (como a troca de prévia) limpa o estado de preparo', () => {
      const subscription = api.preview(REQUEST).subscribe();

      http.expectOne('/api/projects/preview').flush('', { status: 504, statusText: 'Timeout' });
      expect(api.preparing()).toBe(true);

      subscription.unsubscribe();

      expect(api.preparing()).toBe(false);
    });

    it('dois pedidos em preparo mantêm o estado até o último terminar', () => {
      const first = api.preview(REQUEST).subscribe();
      const second = api.preview({ ...REQUEST, artifactId: 'outro' }).subscribe();

      for (const pending of http.match('/api/projects/preview')) {
        pending.flush('', { status: 504, statusText: 'Timeout' });
      }

      expect(api.preparing()).toBe(true);
      first.unsubscribe();
      expect(api.preparing()).toBe(true);
      second.unsubscribe();
      expect(api.preparing()).toBe(false);
    });

    it('500 não é início: falha na hora, sem tentar de novo', () => {
      const result = capture(api.preview(REQUEST));

      http.expectOne('/api/projects/preview').flush('', { status: 500, statusText: 'Erro' });

      http.expectNone('/api/projects/preview');
      expect(result.error()?.failure).toEqual({ kind: 'server' });
      expect(api.preparing()).toBe(false);
    });

    it('o 503 ocupado e o gerador iniciando não gastam o mesmo contador', () => {
      const result = capture(api.preview(REQUEST));

      http
        .expectOne('/api/projects/preview')
        .flush(
          { code: 'BUSY' },
          { status: 503, statusText: 'Busy', headers: { 'Retry-After': '1' } },
        );
      vi.advanceTimersByTime(1000);
      http.expectOne('/api/projects/preview').flush('', { status: 504, statusText: 'Timeout' });
      vi.advanceTimersByTime(STARTING_RETRY_MS);
      http.expectOne('/api/projects/preview').flush(PREVIEW);

      expect(result.values).toEqual([PREVIEW]);
    });
  });
});
