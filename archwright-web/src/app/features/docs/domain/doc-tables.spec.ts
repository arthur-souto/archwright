import type { Catalog } from '@core/catalog/catalog.model';
import catalogData from '@core/catalog/catalog.generated.json';
import { bootRows, dependencyRows, ruleRows } from './doc-tables';

const catalog: Catalog = catalogData;

describe('ruleRows', () => {
  const rows = ruleRows(catalog);

  it('lista cada regra uma vez, em ordem de id, e cobre todas as do catálogo', () => {
    const expected = new Set(
      Object.values(catalog.fitnessRules)
        .flatMap((groups) => [...groups.base, ...Object.values(groups.byDependency).flat()])
        .map((rule) => rule.id),
    );

    expect(rows.map((row) => row.id)).toEqual([...expected].sort());
  });

  it('regra de base entra sempre, e as de web e JPA dizem quando', () => {
    expect(rows.find((row) => row.id === 'FF-LAY-01')?.when).toBe('sempre');
    expect(rows.find((row) => row.id === 'FF-ADP-03')?.when).toContain('Spring Web');
    expect(rows.find((row) => row.id === 'FF-PER-01')?.when).toContain('JPA + PostgreSQL');
  });

  it('as regras de módulo dizem que são só do estilo modular', () => {
    expect(rows.find((row) => row.id === 'FF-MOD-01')?.when).toContain('só no estilo modular');
    expect(rows.find((row) => row.id === 'FF-LAY-01')?.when).not.toContain('só no estilo modular');
  });
});

describe('dependencyRows e bootRows', () => {
  it('uma linha por dependência, com os rótulos do que ela inclui', () => {
    const rows = dependencyRows(catalog);

    expect(rows).toHaveLength(catalog.dependencies.length);
    expect(rows.find((row) => row.id === 'web')?.label).toBe('Spring Web');
  });

  it('as linhas do Boot marcam como fora de suporte só as que passaram da data', () => {
    const newest = catalog.boot.lines[0];
    const end = newest?.freeSupportEnd ?? '';

    expect(bootRows(catalog, end)[0]?.ended).toBe(false);
    expect(bootRows(catalog, '9999-12-31').every((row) => row.ended)).toBe(true);
    expect(bootRows(catalog, '2000-01-01').some((row) => row.ended)).toBe(false);
  });

  it('mostra a data no formato do Brasil', () => {
    expect(bootRows(catalog, '2000-01-01')[0]?.supportEnd).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});
