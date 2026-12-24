import type {
  Catalog,
  Dependency,
  Extra,
  FitnessRule,
  JavaOption,
} from '@core/catalog/catalog.model';

export interface DependencyGroup {
  readonly group: string;
  readonly items: readonly Dependency[];
}

export function bootLineOf(catalog: Catalog, bootVersion: string): string | null {
  return catalog.boot.versions.find((entry) => entry.version === bootVersion)?.line ?? null;
}

export function javaOptionsFor(catalog: Catalog, line: string | null): readonly JavaOption[] {
  return catalog.boot.lines.find((entry) => entry.line === line)?.java ?? [];
}

export function defaultJavaFor(catalog: Catalog, line: string | null): string {
  const options = javaOptionsFor(catalog, line);

  return (options.find((option) => option.isDefault) ?? options[0])?.version ?? '';
}

export function isAvailable(dependency: Dependency, line: string | null): boolean {
  return line === null || dependency.lines.includes(line);
}

export function groupDependencies(dependencies: readonly Dependency[]): readonly DependencyGroup[] {
  const groups = new Map<string, Dependency[]>();

  for (const dependency of dependencies) {
    const items = groups.get(dependency.group) ?? [];
    items.push(dependency);
    groups.set(dependency.group, items);
  }

  return [...groups].map(([group, items]) => ({ group, items }));
}

export function kitDependencies(catalog: Catalog, kitId: string): readonly string[] {
  return catalog.kits.find((kit) => kit.id === kitId)?.dependencies ?? [];
}

export function toggleDependency(
  selected: readonly string[],
  id: string,
  checked: boolean,
): readonly string[] {
  const others = selected.filter((entry) => entry !== id);

  return checked ? [...others, id] : others;
}

export function keepAvailable(
  catalog: Catalog,
  selected: readonly string[],
  line: string | null,
): readonly string[] {
  return selected.filter((id) => {
    const dependency = catalog.dependencies.find((entry) => entry.id === id);

    return dependency === undefined || isAvailable(dependency, line);
  });
}

export function extraEnabled(extra: Extra, selected: readonly string[]): boolean {
  return extra.requires.every((id) => selected.includes(id));
}

export function keepEnabledExtras(
  catalog: Catalog,
  extras: readonly string[],
  selected: readonly string[],
): readonly string[] {
  return extras.filter((id) => {
    const extra = catalog.extras.find((entry) => entry.id === id);

    return extra === undefined || extraEnabled(extra, selected);
  });
}

export function missingRequirement(
  catalog: Catalog,
  extra: Extra,
  selected: readonly string[],
): string {
  const missing = extra.requires.find((id) => !selected.includes(id));

  return catalog.dependencies.find((entry) => entry.id === missing)?.label ?? missing ?? '';
}

export function rulesFor(
  catalog: Catalog,
  styleId: string,
  selected: readonly string[],
): readonly FitnessRule[] {
  const rules = catalog.fitnessRules[styleId];

  if (rules === undefined) {
    return [];
  }

  const extra = Object.entries(rules.byDependency)
    .filter(([id]) => selected.includes(id))
    .flatMap(([, list]) => list);

  return [...rules.base, ...extra];
}

export function impliedLabels(catalog: Catalog, dependency: Dependency): string {
  return dependency.implies
    .map((id) => catalog.dependencies.find((entry) => entry.id === id)?.label ?? id)
    .join(', ');
}
