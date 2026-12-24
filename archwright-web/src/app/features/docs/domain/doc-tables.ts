import type { CatalogText } from '@core/catalog/catalog-text.service';
import { type Catalog, type FitnessRule, supportStatus } from '@core/catalog/catalog.model';
import type { I18n } from '@core/i18n/i18n.service';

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

export function ruleRows(catalog: Catalog, i18n: I18n, text: CatalogText): readonly RuleRow[] {
  const found = new Map<string, { rule: FitnessRule; when: Set<string>; styles: Set<string> }>();

  for (const [style, groups] of Object.entries(catalog.fitnessRules)) {
    const sources: [string, readonly FitnessRule[]][] = [
      [i18n.t('docs.rules.always'), groups.base],
      ...Object.entries(groups.byDependency).map(
        ([dependency, rules]): [string, readonly FitnessRule[]] => [
          i18n.t('docs.rules.with', { dependency: text.dependencyLabel(dependency) }),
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
      description: text.ruleDescription(rule),
      when: describeWhen(i18n, [...when], styles, Object.keys(catalog.fitnessRules).length),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function describeWhen(
  i18n: I18n,
  when: readonly string[],
  styles: ReadonlySet<string>,
  total: number,
): string {
  const base = when.join(', ');
  const onlyModular = styles.size < total && styles.has(MODULAR);

  return onlyModular ? `${base}, ${i18n.t('docs.rules.modularOnly')}` : base;
}

export function dependencyRows(catalog: Catalog, text: CatalogText): readonly DependencyRow[] {
  return catalog.dependencies.map((dependency) => ({
    id: dependency.id,
    label: text.dependencyLabel(dependency.id),
    group: text.groupLabel(dependency.group),
    description: text.dependencyDescription(dependency.id),
    implies: dependency.implies.map((id) => text.dependencyLabel(id)).join(', '),
    lines: dependency.lines.join(', '),
  }));
}

export function bootRows(catalog: Catalog, i18n: I18n, todayIso: string): readonly BootRow[] {
  return catalog.boot.lines.map((line) => ({
    line: line.line,
    latest: line.latestVersion,
    java: line.java.map((option) => option.version).join(', '),
    supportEnd: i18n.isoDate(line.freeSupportEnd),
    ended: supportStatus(line, todayIso) === 'ended',
  }));
}
