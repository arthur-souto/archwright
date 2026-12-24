import type { HistoryEntry } from '@core/storage/history-entry.model';

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filterHistory(
  entries: readonly HistoryEntry[],
  query: string,
): readonly HistoryEntry[] {
  const terms = normalize(query)
    .split(/\s+/)
    .filter((term) => term !== '');

  if (terms.length === 0) {
    return entries;
  }

  return entries.filter((entry) => {
    const choices = entry.choices;
    const haystack = normalize(
      [
        choices.artifactId,
        choices.groupId,
        choices.description,
        choices.architectureStyle,
        choices.bootVersion,
        choices.javaVersion,
        ...choices.dependencies,
        ...choices.modules,
      ].join(' '),
    );

    return terms.every((term) => haystack.includes(term));
  });
}
