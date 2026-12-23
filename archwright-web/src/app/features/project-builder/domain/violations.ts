import type { Violation } from './api.model';

export const FIELD_ORDER = [
  'artifactId',
  'groupId',
  'basePackage',
  'description',
  'bannerText',
  'architectureStyle',
  'modules',
  'bootVersion',
  'javaVersion',
  'kit',
  'dependencies',
  'extras',
] as const;

export function fieldOf(violation: Violation): string {
  return violation.field.split(/[.[]/)[0] ?? violation.field;
}

export function groupByField(
  violations: readonly Violation[],
): Readonly<Record<string, readonly Violation[]>> {
  const groups: Record<string, Violation[]> = {};

  for (const violation of violations) {
    const field = fieldOf(violation);
    const list = groups[field] ?? [];
    list.push(violation);
    groups[field] = list;
  }

  return groups;
}

export function firstInvalidField(violations: readonly Violation[]): string | null {
  const fields = new Set(violations.map(fieldOf));

  return FIELD_ORDER.find((field) => fields.has(field)) ?? [...fields][0] ?? null;
}
