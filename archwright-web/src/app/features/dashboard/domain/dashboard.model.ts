import {
  type Catalog,
  type SupportStatus,
  newestBootLine,
  supportStatus,
} from '@core/catalog/catalog.model';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import type { DocSlug } from '@core/i18n/doc-slugs';
import type { HistoryEntry } from '@core/storage/history-entry.model';

export interface BootSummary {
  readonly version: string;
  readonly line: string;
  readonly supportEnd: string;
  readonly status: SupportStatus;
}

export interface DocShortcut {
  readonly slug: DocSlug;
  readonly title: MessageKey;
  readonly description: MessageKey;
}

const SHORTCUT_SLUGS = [
  'visao-geral',
  'estilos-de-arquitetura',
  'fitness-functions',
  'logs-json',
  'banner',
  'api',
] as const satisfies readonly DocSlug[];

export const DOC_SHORTCUTS: readonly DocShortcut[] = SHORTCUT_SLUGS.map((slug) => ({
  slug,
  title: `docs.title.${slug}` as MessageKey,
  description: `docs.summary.${slug}` as MessageKey,
}));

export function bootSummary(catalog: Catalog, todayIso: string): BootSummary | null {
  const line = newestBootLine(catalog);

  if (line === null) {
    return null;
  }

  return {
    version: line.latestVersion,
    line: line.line,
    supportEnd: line.freeSupportEnd,
    status: supportStatus(line, todayIso),
  };
}

export function recentProjects(
  entries: readonly HistoryEntry[],
  limit: number,
): readonly HistoryEntry[] {
  return [...entries]
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .slice(0, limit);
}
