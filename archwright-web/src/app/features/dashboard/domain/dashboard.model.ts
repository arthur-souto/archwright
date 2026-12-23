import {
  type ArchitectureStyle,
  type Catalog,
  type SupportStatus,
  newestBootLine,
  supportStatus,
} from '@core/catalog/catalog.model';
import type { HistoryEntry } from '@core/storage/history-entry.model';

export interface BootSummary {
  readonly version: string;
  readonly line: string;
  readonly supportEnd: string;
  readonly status: SupportStatus;
}

export interface DocShortcut {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
}

export const DOC_SHORTCUTS: readonly DocShortcut[] = [
  {
    slug: 'visao-geral',
    title: 'Visão geral',
    description: 'O que o Archwright gera e como usar.',
  },
  {
    slug: 'estilos-de-arquitetura',
    title: 'Estilos de arquitetura',
    description: 'Hexagonal modular e hexagonal em camadas.',
  },
  {
    slug: 'fitness-functions',
    title: 'Fitness functions',
    description: 'As regras ArchUnit que mantêm a arquitetura de pé.',
  },
  {
    slug: 'logs-json',
    title: 'Logs JSON e JsonLog',
    description: 'Logs estruturados com traceId e spanId.',
  },
  {
    slug: 'banner',
    title: 'Banner',
    description: 'O banner.txt do projeto gerado.',
  },
  {
    slug: 'api',
    title: 'API',
    description: 'Os endpoints que o site usa e como chamá-los.',
  },
];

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

export function styleLabel(styles: readonly ArchitectureStyle[], id: string): string {
  return styles.find((style) => style.id === id)?.label ?? id;
}
