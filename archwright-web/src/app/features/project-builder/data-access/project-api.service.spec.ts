import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';
import type { ProjectRequest } from '../domain/api.model';
import { ApiError } from './api-failure';
import { MAX_BUSY_RETRIES, ProjectApi } from './project-api.service';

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

  it('a geração também tenta de novo no 503', () => {
    const result = capture(api.generate(REQUEST));

    http.expectOne('/api/projects/generate').flush(new Blob(['{}']), {
      status: 503,
      statusText: 'Busy',
      headers: { 'Retry-After': '1' },
    });
    vi.advanceTimersByTime(1000);
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    expect(result.values).toHaveLength(1);
  });
});
