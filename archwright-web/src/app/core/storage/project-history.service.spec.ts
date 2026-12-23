import { TestBed } from '@angular/core/testing';
import { HISTORY_LIMIT, type HistoryEntry } from './history-entry.model';
import { ProjectHistory } from './project-history.service';

function entry(id: string): HistoryEntry {
  return {
    id,
    createdAt: '2026-12-23T10:00:00.000Z',
    fileCount: null,
    choices: {
      artifactId: `projeto-${id}`,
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
    },
  };
}

describe('ProjectHistory', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('guarda, recarrega e remove entradas', () => {
    const history = TestBed.inject(ProjectHistory);

    history.add(entry('1'));
    history.add(entry('2'));
    expect(history.entries().map((item) => item.id)).toEqual(['2', '1']);

    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(ProjectHistory);
    expect(reloaded.entries().map((item) => item.id)).toEqual(['2', '1']);

    reloaded.remove('2');
    expect(reloaded.entries().map((item) => item.id)).toEqual(['1']);

    reloaded.clear();
    expect(reloaded.entries()).toEqual([]);
    expect(reloaded.unavailable()).toBe(false);
  });

  it('a mesma entrada não duplica', () => {
    const history = TestBed.inject(ProjectHistory);

    history.add(entry('1'));
    history.add(entry('1'));

    expect(history.entries()).toHaveLength(1);
  });

  it('mantém só as últimas entradas', () => {
    const history = TestBed.inject(ProjectHistory);

    for (let index = 0; index < HISTORY_LIMIT + 5; index++) {
      history.add(entry(String(index)));
    }

    expect(history.entries()).toHaveLength(HISTORY_LIMIT);
    expect(history.entries()[0]?.id).toBe(String(HISTORY_LIMIT + 4));
  });

  it('dado corrompido no navegador não quebra: histórico vazio e aviso de indisponível', () => {
    localStorage.setItem('aw.history.v1', '{corrompido');

    const history = TestBed.inject(ProjectHistory);

    expect(history.entries()).toEqual([]);
    expect(history.unavailable()).toBe(true);
  });

  it('se o navegador recusar a gravação, a lista continua na memória e avisa', () => {
    const history = TestBed.inject(ProjectHistory);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });

    history.add(entry('1'));

    expect(history.entries()).toHaveLength(1);
    expect(history.unavailable()).toBe(true);
  });
});
