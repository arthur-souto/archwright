import type { HistoryEntry } from '@core/storage/history-entry.model';
import { filterHistory } from './history-filter';

function entry(id: string, artifactId: string, dependencies: string[]): HistoryEntry {
  return {
    id,
    createdAt: '2026-12-23T10:00:00.000Z',
    fileCount: null,
    choices: {
      artifactId,
      groupId: 'com.acme',
      basePackage: '',
      description: 'Serviço de Pagamentos',
      architectureStyle: 'HEXAGONAL_LAYERED',
      modules: [],
      bootVersion: '4.2.1',
      javaVersion: '25',
      kit: 'NONE',
      dependencies,
      extras: [],
      fitnessFunctions: true,
      bannerText: '',
    },
  };
}

const ENTRIES = [entry('1', 'pedido-api', ['web', 'jpa']), entry('2', 'estoque', ['web'])];

describe('filterHistory', () => {
  it('sem busca devolve tudo', () => {
    expect(filterHistory(ENTRIES, '   ')).toBe(ENTRIES);
  });

  it('busca por nome, dependência e versão, sem diferenciar maiúsculas', () => {
    expect(filterHistory(ENTRIES, 'PEDIDO').map((item) => item.id)).toEqual(['1']);
    expect(filterHistory(ENTRIES, 'jpa').map((item) => item.id)).toEqual(['1']);
    expect(filterHistory(ENTRIES, '4.2.1').map((item) => item.id)).toEqual(['1', '2']);
  });

  it('ignora acentos e exige todos os termos', () => {
    expect(filterHistory(ENTRIES, 'servico pagamentos').map((item) => item.id)).toEqual(['1', '2']);
    expect(filterHistory(ENTRIES, 'estoque jpa')).toEqual([]);
  });
});
