import {
  type Catalog,
  type FitnessRule,
  formatIsoDate,
  supportStatus,
} from '@core/catalog/catalog.model';

export interface RuleRow {
  readonly id: string;
  readonly description: string;
  readonly when: string;
}

export interface DependencyRow {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly description: string;
  readonly implies: string;
  readonly lines: string;
}

export interface BootRow {
  readonly line: string;
  readonly latest: string;
  readonly java: string;
  readonly supportEnd: string;
  readonly ended: boolean;
}

const MODULAR = 'HEXAGONAL_MODULAR';

export function ruleRows(catalog: Catalog): readonly RuleRow[] {
  const found = new Map<string, { rule: FitnessRule; when: Set<string>; styles: Set<string> }>();

  for (const [style, groups] of Object.entries(catalog.fitnessRules)) {
    const sources: [string, readonly FitnessRule[]][] = [
      ['sempre', groups.base],
      ...Object.entries(groups.byDependency).map(
        ([dependency, rules]): [string, readonly FitnessRule[]] => [
          `com ${labelOf(catalog, dependency)}`,
          rules,
        ],
      ),
    ];

    for (const [when, rules] of sources) {
      for (const rule of rules) {
        const entry = found.get(rule.id) ?? { rule, when: new Set(), styles: new Set() };
        entry.when.add(when);
        entry.styles.add(style);
        found.set(rule.id, entry);
      }
    }
  }

  return [...found.values()]
    .map(({ rule, when, styles }) => ({
      id: rule.id,
      description: rule.description,
      when: describeWhen([...when], styles, Object.keys(catalog.fitnessRules).length),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function describeWhen(when: readonly string[], styles: ReadonlySet<string>, total: number): string {
  const base = when.join(', ');
  const onlyModular = styles.size < total && styles.has(MODULAR);

  return onlyModular ? `${base}, só no estilo modular` : base;
}

function labelOf(catalog: Catalog, id: string): string {
  return catalog.dependencies.find((dependency) => dependency.id === id)?.label ?? id;
}

export function dependencyRows(catalog: Catalog): readonly DependencyRow[] {
  return catalog.dependencies.map((dependency) => ({
    id: dependency.id,
    label: dependency.label,
    group: dependency.group,
    description: dependency.description,
    implies: dependency.implies.map((id) => labelOf(catalog, id)).join(', '),
    lines: dependency.lines.join(', '),
  }));
}

export function bootRows(catalog: Catalog, todayIso: string): readonly BootRow[] {
  return catalog.boot.lines.map((line) => ({
    line: line.line,
    latest: line.latestVersion,
    java: line.java.map((option) => option.version).join(', '),
    supportEnd: formatIsoDate(line.freeSupportEnd),
    ended: supportStatus(line, todayIso) === 'ended',
  }));
}
