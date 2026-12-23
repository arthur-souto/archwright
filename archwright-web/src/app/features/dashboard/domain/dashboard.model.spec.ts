import type { Catalog } from '@core/catalog/catalog.model';
import type { HistoryEntry } from '@core/storage/history-entry.model';
import { bootSummary, recentProjects, styleLabel } from './dashboard.model';

const CATALOG: Catalog = {
  architectureStyles: [
    {
      id: 'HEXAGONAL_LAYERED',
      label: 'Hexagonal em camadas',
      description: '',
      modulesLabel: 'Agregados',
      modulesRequired: false,
    },
  ],
  boot: {
    versions: [],
    lines: [
      { line: '4.2', latestVersion: '4.2.1', freeSupportEnd: '2027-12-31', java: [] },
      { line: '4.0', latestVersion: '4.0.11', freeSupportEnd: '2026-12-31', java: [] },
    ],
  },
  kits: [],
  dependencies: [],
  extras: [],
  fitnessRules: {},
};

function entry(id: string, createdAt: string): HistoryEntry {
  return {
    id,
    createdAt,
    fileCount: null,
    choices: {
      artifactId: id,
      groupId: 'com.acme',
      basePackage: '',
      description: '',
      architectureStyle: 'HEXAGONAL_LAYERED',
      modules: [],
      bootVersion: '4.2.1',
      javaVersion: '25',
      kit: 'NONE',
      dependencies: [],
      extras: [],
      fitnessFunctions: true,
      bannerText: '',
    },
  };
}

describe('dashboard model', () => {
  it('resume a linha mais nova do Boot com o estado do suporte', () => {
    expect(bootSummary(CATALOG, '2026-12-23')).toEqual({
      version: '4.2.1',
      line: '4.2',
      supportEnd: '2027-12-31',
      status: 'supported',
    });
    expect(bootSummary(CATALOG, '2028-01-01')?.status).toBe('ended');
  });

  it('sem linhas no catálogo não há resumo', () => {
    expect(bootSummary({ ...CATALOG, boot: { versions: [], lines: [] } }, '2026-12-23')).toBeNull();
  });

  it('os recentes vêm do mais novo para o mais antigo, limitados', () => {
    const entries = [
      entry('a', '2026-12-20T10:00:00.000Z'),
      entry('c', '2026-12-22T10:00:00.000Z'),
      entry('b', '2026-12-21T10:00:00.000Z'),
    ];

    expect(recentProjects(entries, 2).map((item) => item.id)).toEqual(['c', 'b']);
    expect(entries.map((item) => item.id)).toEqual(['a', 'c', 'b']);
  });

  it('traduz o id do estilo e, se não conhecer, devolve o próprio id', () => {
    expect(styleLabel(CATALOG.architectureStyles, 'HEXAGONAL_LAYERED')).toBe(
      'Hexagonal em camadas',
    );
    expect(styleLabel(CATALOG.architectureStyles, 'OUTRO')).toBe('OUTRO');
  });
});
