import { type HistoryEntry, parseHistory } from './history-entry.model';

const ENTRY: HistoryEntry = {
  id: 'a',
  createdAt: '2026-12-23T10:00:00.000Z',
  fileCount: 42,
  choices: {
    artifactId: 'pedido-api',
    groupId: 'com.acme',
    basePackage: '',
    description: '',
    architectureStyle: 'HEXAGONAL_LAYERED',
    modules: ['pedido'],
    bootVersion: '4.2.1',
    javaVersion: '25',
    kit: 'NONE',
    dependencies: ['web'],
    extras: [],
    fitnessFunctions: true,
    bannerText: '',
  },
};

describe('parseHistory', () => {
  it('sem nada guardado, o histórico é vazio', () => {
    expect(parseHistory(null)).toEqual([]);
  });

  it('lê as entradas válidas', () => {
    expect(parseHistory(JSON.stringify([ENTRY]))).toEqual([ENTRY]);
  });

  it('descarta entradas inválidas e mantém as boas', () => {
    const broken = { ...ENTRY, createdAt: 'ontem' };
    const missing = { id: 'x' };

    expect(parseHistory(JSON.stringify([broken, missing, 1, null, ENTRY]))).toEqual([ENTRY]);
  });

  it('JSON quebrado ou que não é uma lista é tratado como dado corrompido', () => {
    expect(parseHistory('{')).toBeNull();
    expect(parseHistory('{"a":1}')).toBeNull();
  });
});
