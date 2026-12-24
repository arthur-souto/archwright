import type { DocBlock, DocPage } from './doc.model';
import { plainText } from '@shared/ui/rich-text/rich-text';

export interface SearchHit {
  readonly slug: string;
  readonly pageTitle: string;
  readonly heading: string | null;
  readonly anchor: string | null;
  readonly snippet: string;
}

const MAX_HITS = 20;
const SNIPPET_RADIUS = 70;

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function searchDocs(pages: readonly DocPage[], query: string): readonly SearchHit[] {
  const terms = normalize(query)
    .split(/\s+/)
    .filter((term) => term.length > 1);

  if (terms.length === 0) {
    return [];
  }

  const hits: SearchHit[] = [];

  for (const page of pages) {
    const titleText = normalize(`${page.title} ${page.summary}`);

    if (terms.every((term) => titleText.includes(term))) {
      hits.push({
        slug: page.slug,
        pageTitle: page.title,
        heading: null,
        anchor: null,
        snippet: page.summary,
      });
    }

    let heading: { id: string; text: string } | null = null;

    for (const block of page.blocks) {
      if (block.kind === 'heading') {
        heading = { id: block.id, text: block.text };
      }

      const text = textOf(block);
      const haystack = normalize(text);

      if (text !== '' && terms.every((term) => haystack.includes(term))) {
        hits.push({
          slug: page.slug,
          pageTitle: page.title,
          heading: heading?.text ?? null,
          anchor: heading?.id ?? null,
          snippet: snippetOf(text, haystack, terms),
        });
      }
    }
  }

  return hits.slice(0, MAX_HITS);
}

export function textOf(block: DocBlock): string {
  switch (block.kind) {
    case 'heading':
      return block.text;
    case 'paragraph':
    case 'note':
      return plainText(block.text);
    case 'list':
      return block.items.map(plainText).join(' ');
    case 'code':
      return `${block.label}. ${block.code}`;
    case 'table':
      return [block.caption, ...block.head, ...block.rows.flat()].map(plainText).join(' ');
    default:
      return '';
  }
}

function snippetOf(text: string, haystack: string, terms: readonly string[]): string {
  const first = Math.min(...terms.map((term) => haystack.indexOf(term)));
  const start = Math.max(0, first - SNIPPET_RADIUS);
  const end = Math.min(text.length, first + SNIPPET_RADIUS);
  const clean = text.slice(start, end).replace(/\s+/g, ' ').trim();

  return `${start > 0 ? '…' : ''}${clean}${end < text.length ? '…' : ''}`;
}
