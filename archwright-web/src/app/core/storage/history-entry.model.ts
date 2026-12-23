export interface ProjectChoices {
  readonly artifactId: string;
  readonly groupId: string;
  readonly basePackage: string;
  readonly description: string;
  readonly architectureStyle: string;
  readonly modules: readonly string[];
  readonly bootVersion: string;
  readonly javaVersion: string;
  readonly kit: string;
  readonly dependencies: readonly string[];
  readonly extras: readonly string[];
  readonly fitnessFunctions: boolean;
  readonly bannerText: string;
}

export interface HistoryEntry {
  readonly id: string;
  readonly createdAt: string;
  readonly fileCount: number | null;
  readonly choices: ProjectChoices;
}

export const HISTORY_LIMIT = 50;

export function parseHistory(raw: string | null): readonly HistoryEntry[] | null {
  if (raw === null) {
    return [];
  }

  try {
    const value: unknown = JSON.parse(raw);

    if (!Array.isArray(value)) {
      return null;
    }

    return value.filter(isHistoryEntry);
  } catch {
    return null;
  }
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const entry = value as Partial<Record<keyof HistoryEntry, unknown>>;
  const choices = entry.choices as Partial<Record<keyof ProjectChoices, unknown>> | undefined;

  return (
    typeof entry.id === 'string' &&
    typeof entry.createdAt === 'string' &&
    !Number.isNaN(Date.parse(entry.createdAt)) &&
    typeof choices === 'object' &&
    typeof choices.artifactId === 'string' &&
    typeof choices.architectureStyle === 'string' &&
    typeof choices.bootVersion === 'string' &&
    Array.isArray(choices.dependencies)
  );
}
