import { TestBed } from '@angular/core/testing';
import catalogData from './catalog.generated.json';
import {
  type BootLine,
  type Catalog,
  formatIsoDate,
  newestBootLine,
  supportStatus,
} from './catalog.model';
import { CatalogService } from './catalog.service';

const LINE: BootLine = {
  line: '4.0',
  latestVersion: '4.0.11',
  freeSupportEnd: '2026-12-31',
  java: [],
};

describe('catalog model', () => {
  it('a linha ainda tem suporte no último dia e perde no dia seguinte', () => {
    expect(supportStatus(LINE, '2026-12-31')).toBe('supported');
    expect(supportStatus(LINE, '2027-01-01')).toBe('ended');
  });

  it('formata a data ISO como dia/mês/ano', () => {
    expect(formatIsoDate('2027-12-31')).toBe('31/12/2027');
  });

  it('a linha mais nova é a primeira do catálogo', () => {
    const catalog = TestBed.inject(CatalogService).catalog;

    expect(newestBootLine(catalog)?.line).toBe(catalog.boot.lines[0]?.line);
    expect(newestBootLine({ ...catalog, boot: { versions: [], lines: [] } })).toBeNull();
  });

  it('o catálogo gerado pelo engine tem estilos, linhas com fim de suporte e dependências', () => {
    const catalog: Catalog = catalogData;

    expect(catalog.architectureStyles.map((style) => style.id)).toEqual([
      'HEXAGONAL_MODULAR',
      'HEXAGONAL_LAYERED',
    ]);
    expect(catalog.boot.lines.length).toBeGreaterThan(0);
    expect(
      catalog.boot.lines.every((line) => /^\d{4}-\d{2}-\d{2}$/.test(line.freeSupportEnd)),
    ).toBe(true);
    expect(catalog.dependencies.map((dependency) => dependency.id)).toContain('logs-json');
    expect(Object.keys(catalog.fitnessRules)).toEqual(
      catalog.architectureStyles.map((style) => style.id),
    );
  });
});
