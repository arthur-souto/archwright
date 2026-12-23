import catalogData from '@core/catalog/catalog.generated.json';
import type { Catalog } from '@core/catalog/catalog.model';
import {
  bootLineOf,
  defaultJavaFor,
  extraEnabled,
  groupDependencies,
  impliedLabels,
  isAvailable,
  keepAvailable,
  keepEnabledExtras,
  kitDependencies,
  missingRequirement,
  rulesFor,
  toggleDependency,
} from './dependency-rules';

const catalog: Catalog = catalogData;

describe('dependency rules', () => {
  it('descobre a linha pela versão do Boot', () => {
    expect(bootLineOf(catalog, '4.2.1')).toBe('4.2');
    expect(bootLineOf(catalog, '9.9.9')).toBeNull();
  });

  it('o Java sugerido é o marcado como padrão da linha', () => {
    expect(defaultJavaFor(catalog, '4.2')).toBe('25');
    expect(defaultJavaFor(catalog, 'inexistente')).toBe('');
  });

  it('o kit Básico marca as dependências do catálogo e o Nenhum não marca nenhuma', () => {
    expect(kitDependencies(catalog, 'BASIC')).toContain('jpa');
    expect(kitDependencies(catalog, 'NONE')).toEqual([]);
    expect(kitDependencies(catalog, 'OUTRO')).toEqual([]);
  });

  it('marca e desmarca sem duplicar', () => {
    expect(toggleDependency(['web'], 'jpa', true)).toEqual(['web', 'jpa']);
    expect(toggleDependency(['web', 'jpa'], 'jpa', true)).toEqual(['web', 'jpa']);
    expect(toggleDependency(['web', 'jpa'], 'jpa', false)).toEqual(['web']);
  });

  it('agrupa as dependências na ordem do catálogo', () => {
    const groups = groupDependencies(catalog.dependencies);

    expect(groups.map((group) => group.group)[0]).toBe(catalog.dependencies[0]?.group);
    expect(groups.flatMap((group) => group.items)).toHaveLength(catalog.dependencies.length);
  });

  it('remove as dependências que a linha do Boot não oferece', () => {
    const only = catalog.dependencies.find((dependency) => dependency.lines.length < 10);

    if (only === undefined) {
      expect(keepAvailable(catalog, ['web'], '2.7')).toContain('web');
      return;
    }

    const missingLine = catalog.boot.lines
      .map((line) => line.line)
      .find((line) => !only.lines.includes(line));

    expect(isAvailable(only, missingLine ?? null)).toBe(missingLine === undefined);
    expect(keepAvailable(catalog, [only.id], missingLine ?? null)).toEqual(
      missingLine === undefined ? [only.id] : [],
    );
  });

  it('extras que exigem uma dependência ficam desativados sem ela e saem da seleção', () => {
    const compose = catalog.extras.find((extra) => extra.id === 'docker-compose');

    expect(compose).toBeDefined();

    if (compose) {
      expect(extraEnabled(compose, [])).toBe(false);
      expect(extraEnabled(compose, ['jpa'])).toBe(true);
      expect(missingRequirement(catalog, compose, [])).toBe(
        catalog.dependencies.find((dependency) => dependency.id === 'jpa')?.label,
      );
    }

    expect(keepEnabledExtras(catalog, ['docker-compose', 'github-actions'], ['web'])).toEqual([
      'github-actions',
    ]);
    expect(keepEnabledExtras(catalog, ['docker-compose'], ['jpa'])).toEqual(['docker-compose']);
  });

  it('as regras de fitness somam as da base e as das dependências escolhidas', () => {
    const base = rulesFor(catalog, 'HEXAGONAL_LAYERED', []);
    const withJpa = rulesFor(catalog, 'HEXAGONAL_LAYERED', ['jpa']);

    expect(base.length).toBeGreaterThan(0);
    expect(withJpa.length).toBeGreaterThan(base.length);
    expect(withJpa.map((rule) => rule.id)).toContain('FF-PER-01');
    expect(rulesFor(catalog, 'DESCONHECIDO', ['jpa'])).toEqual([]);
  });

  it('lista o que uma dependência inclui, quando inclui algo', () => {
    const implying = catalog.dependencies.find((dependency) => dependency.implies.length > 0);

    if (implying) {
      expect(impliedLabels(catalog, implying)).not.toBe('');
    }

    const plain = catalog.dependencies.find((dependency) => dependency.implies.length === 0);

    if (plain) {
      expect(impliedLabels(catalog, plain)).toBe('');
    }
  });
});
