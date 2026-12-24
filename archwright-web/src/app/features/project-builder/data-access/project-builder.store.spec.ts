import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Downloader } from '@core/http/download.service';
import { ProjectHistory } from '@core/storage/project-history.service';
import { Clock } from '@core/time/clock';
import type { PreviewResponse } from '../domain/api.model';
import { PREVIEW_DEBOUNCE_MS, ProjectBuilderStore } from './project-builder.store';

const PREVIEW: PreviewResponse = {
  files: [{ path: 'pom.xml', lines: 30, description: '' }],
  dependencies: [],
  fitnessRules: [],
  warnings: [],
  banner: '',
  bannerHiddenByJsonLogs: false,
};

class FixedClock extends Clock {
  override now(): Date {
    return new Date('2026-12-23T12:00:00.000Z');
  }
}

describe('ProjectBuilderStore', () => {
  let http: HttpTestingController;
  let store: ProjectBuilderStore;
  let saved: { name: string; size: number }[];

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('aw.locale', 'pt-BR');
    saved = [];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProjectBuilderStore,
        { provide: Clock, useClass: FixedClock },
        {
          provide: Downloader,
          useValue: {
            save: (blob: Blob, name: string) => saved.push({ name, size: blob.size }),
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ProjectBuilderStore);
    TestBed.tick();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function settle(): void {
    TestBed.tick();
    vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS);
  }

  function fill(): void {
    store.form.patchValue({
      artifactId: 'pedido-api',
      groupId: 'com.acme',
      modulesText: 'pedidos',
    });
    TestBed.tick();
  }

  it('começa com o modelo Monólito modular, o Boot mais novo e o Java sugerido', () => {
    const choices = store.choices();

    expect(choices.architectureStyle).toBe('HEXAGONAL_MODULAR');
    expect(choices.kit).toBe('BASIC');
    expect(choices.dependencies).toContain('jpa');
    expect(choices.bootVersion).toBe(store.catalog.boot.lines[0]?.latestVersion);
    expect(choices.bannerText).toBe('');
    expect(choices.artifactId).toBe('');
  });

  it('o preview só sai depois que a digitação para, e só o último pedido vale', () => {
    http.expectNone('/api/projects/preview');
    vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS - 1);
    http.expectNone('/api/projects/preview');

    store.form.patchValue({ artifactId: 'p' });
    TestBed.tick();
    vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS - 1);
    store.form.patchValue({ artifactId: 'pe' });
    TestBed.tick();
    vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS - 1);
    http.expectNone('/api/projects/preview');
    vi.advanceTimersByTime(1);

    const request = http.expectOne('/api/projects/preview');
    expect((request.request.body as { artifactId: string }).artifactId).toBe('pe');
  });

  it('um pedido novo cancela o anterior e o resultado antigo não sobrescreve o novo', () => {
    settle();
    const first = http.expectOne('/api/projects/preview');

    store.form.patchValue({ artifactId: 'novo' });
    settle();
    const second = http.expectOne('/api/projects/preview');

    expect(first.cancelled).toBe(true);
    second.flush(PREVIEW);
    expect(store.preview().status).toBe('ready');
    expect(store.preview().result).toEqual(PREVIEW);
  });

  it('enquanto atualiza, o último resultado continua visível', () => {
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);

    store.form.patchValue({ artifactId: 'novo' });
    settle();

    expect(store.preview().status).toBe('loading');
    expect(store.preview().result).toEqual(PREVIEW);
    http.expectOne('/api/projects/preview');
  });

  it('com campos vazios a prévia usa nomes provisórios e avisa', () => {
    settle();
    const request = http.expectOne('/api/projects/preview');

    expect((request.request.body as { artifactId: string }).artifactId).toBe('meu-projeto');
    request.flush(PREVIEW);
    expect(store.preview().provisional).toBe(true);

    fill();
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);
    expect(store.preview().provisional).toBe(false);
  });

  it('violações do preview só aparecem no campo depois que ele foi tocado', () => {
    store.form.patchValue({ artifactId: 'Pedido API' });
    settle();
    http.expectOne('/api/projects/preview').flush(
      {
        code: 'VALIDATION_FAILED',
        violations: [{ code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} }],
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(store.preview().status).toBe('invalid');
    expect(store.errorsFor('artifactId')).toEqual([]);

    store.touch('artifactId');

    expect(store.errorsFor('artifactId')).toEqual([
      'Use letras minúsculas, números, - ou ., começando com letra (até 64).',
    ]);
  });

  it('falha de rede no preview vira estado de erro, com o último resultado preservado', () => {
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);
    store.form.patchValue({ artifactId: 'novo' });
    settle();
    http.expectOne('/api/projects/preview').error(new ProgressEvent('error'));

    expect(store.preview().status).toBe('error');
    expect(store.preview().failure).toEqual({ kind: 'network' });
    expect(store.preview().result).toEqual(PREVIEW);
  });

  it('tentar de novo repete o pedido sem esperar a digitação', () => {
    settle();
    http.expectOne('/api/projects/preview').error(new ProgressEvent('error'));

    store.retryPreview();

    http.expectOne('/api/projects/preview').flush(PREVIEW);
    expect(store.preview().status).toBe('ready');
  });

  it('trocar o kit marca as dependências dele; o Nenhum as limpa e tira extras que dependiam delas', () => {
    store.setExtra('docker-compose', true);
    expect(store.choices().extras).toContain('docker-compose');

    store.selectKit('NONE');

    expect(store.choices().dependencies).toEqual([]);
    expect(store.choices().extras).toEqual([]);

    store.selectKit('BASIC');
    expect(store.choices().dependencies).toContain('web');
  });

  it('trocar o Boot ajusta o Java para uma versão válida da linha', () => {
    const lines = store.catalog.boot.lines;
    const oldest = lines[lines.length - 1];
    const version = oldest?.latestVersion ?? '';

    store.form.patchValue({ javaVersion: '25' });
    store.selectBoot(version);

    const allowed = oldest?.java.map((option) => option.version) ?? [];
    expect(allowed).toContain(store.choices().javaVersion);
    expect(store.choices().bootVersion).toBe(version);
  });

  it('gerar baixa o ZIP, salva no histórico e mostra o resumo', () => {
    fill();
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);

    store.generate();
    const request = http.expectOne('/api/projects/generate');
    expect((request.request.body as { artifactId: string }).artifactId).toBe('pedido-api');
    request.flush(new Blob(['zip!']), {
      headers: { 'Content-Disposition': 'attachment; filename="pedido-api.zip"' },
    });

    expect(saved).toEqual([{ name: 'pedido-api.zip', size: 4 }]);
    expect(store.generated()).toEqual({
      filename: 'pedido-api.zip',
      bytes: 4,
      fileCount: 1,
      artifactId: 'pedido-api',
    });
    expect(store.generating()).toBe(false);

    const history = TestBed.inject(ProjectHistory).entries();
    expect(history).toHaveLength(1);
    expect(history[0]?.choices.artifactId).toBe('pedido-api');
    expect(history[0]?.createdAt).toBe('2026-12-23T12:00:00.000Z');
  });

  it('o histórico guarda as escolhas do clique, mesmo que o formulário mude durante a geração', () => {
    fill();
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);

    store.generate();
    store.form.patchValue({ artifactId: 'outro-nome', groupId: 'org.outra' });
    TestBed.tick();
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']), {
      headers: { 'Content-Disposition': 'attachment; filename="pedido-api.zip"' },
    });

    const entry = TestBed.inject(ProjectHistory).entries()[0];
    expect(entry?.choices.artifactId).toBe('pedido-api');
    expect(entry?.choices.groupId).toBe('com.acme');
    expect(entry?.fileCount).toBe(1);
    expect(store.generated()?.artifactId).toBe('pedido-api');
  });

  it('o total de arquivos fica nulo se a prévia é provisória', () => {
    store.form.patchValue({ artifactId: 'pedido-api' });
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);
    expect(store.preview().provisional).toBe(true);

    store.generate();
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    expect(TestBed.inject(ProjectHistory).entries()[0]?.fileCount).toBeNull();
  });

  it('o total de arquivos fica nulo se a prévia é de outro pedido', () => {
    fill();
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);

    store.form.patchValue({ artifactId: 'editado-depois' });
    TestBed.tick();
    store.generate();
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    const entry = TestBed.inject(ProjectHistory).entries()[0];
    expect(entry?.choices.artifactId).toBe('editado-depois');
    expect(entry?.fileCount).toBeNull();
  });

  it('o total de arquivos fica nulo se a última prévia falhou e só resta a antiga', () => {
    fill();
    settle();
    http.expectOne('/api/projects/preview').flush(PREVIEW);
    store.form.patchValue({ artifactId: 'novo-nome' });
    settle();
    http.expectOne('/api/projects/preview').error(new ProgressEvent('error'));

    store.generate();
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));

    expect(TestBed.inject(ProjectHistory).entries()[0]?.fileCount).toBeNull();
  });

  it('impede clique duplo enquanto gera', () => {
    fill();

    store.generate();
    store.generate();
    store.generate();

    expect(store.generating()).toBe(true);
    expect(http.match('/api/projects/generate')).toHaveLength(1);
  });

  it('erro de validação ao gerar marca os campos, mostra tudo e pede foco no primeiro', async () => {
    store.generate();
    http.expectOne('/api/projects/generate').flush(
      new Blob([
        JSON.stringify({
          code: 'VALIDATION_FAILED',
          violations: [
            { code: 'INVALID_GROUP_ID', field: 'groupId', params: {} },
            { code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} },
          ],
        }),
      ]),
      { status: 400, statusText: 'Bad Request' },
    );
    await vi.advanceTimersByTimeAsync(0);

    expect(saved).toEqual([]);
    expect(store.generating()).toBe(false);
    expect(store.errorsFor('artifactId')).toHaveLength(1);
    expect(store.errorsFor('groupId')).toHaveLength(1);
    expect(store.invalidFieldCount()).toBe(2);
    expect(store.focusRequest()?.field).toBe('artifactId');
    expect(TestBed.inject(ProjectHistory).entries()).toEqual([]);
  });

  it('focusFirstError pede foco no primeiro campo com erro, na ordem do formulário', async () => {
    store.generate();
    http.expectOne('/api/projects/generate').flush(
      new Blob([
        JSON.stringify({
          code: 'VALIDATION_FAILED',
          violations: [
            { code: 'INVALID_GROUP_ID', field: 'groupId', params: {} },
            { code: 'UNKNOWN_KIT', field: 'kit', params: {} },
          ],
        }),
      ]),
      { status: 400, statusText: 'Bad Request' },
    );
    await vi.advanceTimersByTimeAsync(0);
    const first = store.focusRequest();

    store.focusFirstError();

    expect(first?.field).toBe('groupId');
    expect(store.focusRequest()?.field).toBe('groupId');
    expect(store.focusRequest()?.nonce).toBeGreaterThan(first?.nonce ?? 0);
  });

  it('focusFirstError sem erros não faz nada', () => {
    store.focusFirstError();

    expect(store.focusRequest()).toBeNull();
  });

  it('editar o formulário limpa os erros vindos da geração', async () => {
    store.generate();
    http.expectOne('/api/projects/generate').flush(
      new Blob([
        JSON.stringify({
          code: 'VALIDATION_FAILED',
          violations: [{ code: 'INVALID_GROUP_ID', field: 'groupId', params: {} }],
        }),
      ]),
      { status: 400, statusText: 'Bad Request' },
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(store.errorsFor('groupId')).toHaveLength(1);

    store.form.patchValue({ groupId: 'com.acme' });

    expect(store.errorsFor('groupId')).toEqual([]);
  });

  it('falha de servidor ao gerar não salva histórico e permite tentar de novo', async () => {
    fill();
    store.generate();
    http
      .expectOne('/api/projects/generate')
      .flush(new Blob(['{}']), { status: 500, statusText: 'Erro' });
    await vi.advanceTimersByTimeAsync(0);

    expect(store.generateFailure()).toEqual({ kind: 'server' });
    expect(store.generating()).toBe(false);
    expect(TestBed.inject(ProjectHistory).entries()).toEqual([]);

    store.generate();
    http.expectOne('/api/projects/generate').flush(new Blob(['zip']));
    expect(store.generateFailure()).toBeNull();
    expect(store.generated()).not.toBeNull();
  });
});
