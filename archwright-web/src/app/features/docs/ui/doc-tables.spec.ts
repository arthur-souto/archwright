import { TestBed } from '@angular/core/testing';
import { CatalogText } from '@core/catalog/catalog-text.service';
import type { Catalog } from '@core/catalog/catalog.model';
import { I18n } from '@core/i18n/i18n.service';
import catalogData from '@core/catalog/catalog.generated.json';
import { bootRows, dependencyRows, ruleRows } from '../domain/doc-tables';

const catalog: Catalog = catalogData;

const i18n = (): I18n => TestBed.inject(I18n);
const text = (): CatalogText => TestBed.inject(CatalogText);

describe('ruleRows', () => {
  let rows: ReturnType<typeof ruleRows> = [];

  beforeEach(() => {
    rows = ruleRows(catalog, i18n(), text());
  });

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
    const rows = dependencyRows(catalog, text());

    expect(rows).toHaveLength(catalog.dependencies.length);
    expect(rows.find((row) => row.id === 'web')?.label).toBe('Spring Web');
  });

  it('as linhas do Boot marcam como fora de suporte só as que passaram da data', () => {
    const newest = catalog.boot.lines[0];
    const end = newest?.freeSupportEnd ?? '';

    expect(bootRows(catalog, i18n(), end)[0]?.ended).toBe(false);
    expect(bootRows(catalog, i18n(), '9999-12-31').every((row) => row.ended)).toBe(true);
    expect(bootRows(catalog, i18n(), '2000-01-01').some((row) => row.ended)).toBe(false);
  });

  it('mostra a data no formato do Brasil', () => {
    expect(bootRows(catalog, i18n(), '2000-01-01')[0]?.supportEnd).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});

describe('tabelas em inglês', () => {
  beforeEach(() => {
    i18n().set('en');
  });

  it('as regras dizem quando entram, em inglês', () => {
    const rows = ruleRows(catalog, i18n(), text());

    expect(rows.find((row) => row.id === 'FF-LAY-01')?.when).toBe('always');
    expect(rows.find((row) => row.id === 'FF-ADP-03')?.when).toContain('with Spring Web');
    expect(rows.find((row) => row.id === 'FF-MOD-01')?.when).toContain('modular style only');
    expect(rows.find((row) => row.id === 'FF-LAY-01')?.description).toBe(
      'Dependencies only point adapter/infrastructure → application → domain.',
    );
  });

  it('as dependências saem com texto e grupo em inglês', () => {
    const jpa = dependencyRows(catalog, text()).find((row) => row.id === 'jpa');

    expect(jpa?.description).toBe('Spring Data JPA with the PostgreSQL driver.');
    expect(jpa?.group).toBe('Data');
  });

  it('a data de fim do suporte usa o formato do inglês', () => {
    expect(bootRows(catalog, i18n(), '2000-01-01')[0]?.supportEnd).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(i18n().isoDate('2027-12-31')).toBe('12/31/2027');
  });
});
