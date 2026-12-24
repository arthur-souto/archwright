import type { DocSlug } from '@core/i18n/doc-slugs';

export type DocBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'heading'; readonly id: string; readonly text: string }
  | { readonly kind: 'list'; readonly items: readonly string[]; readonly ordered?: boolean }
  | { readonly kind: 'code'; readonly label: string; readonly code: string }
  | { readonly kind: 'note'; readonly tone: 'info' | 'warning'; readonly text: string }
  | {
      readonly kind: 'table';
      readonly caption: string;
      readonly head: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | { readonly kind: 'rules' }
  | { readonly kind: 'dependencies' }
  | { readonly kind: 'bootLines' };

export interface DocPageContent {
  readonly slug: DocSlug;
  readonly icon:
    | 'book'
    | 'cube'
    | 'text-bullet-list'
    | 'code'
    | 'document'
    | 'globe'
    | 'info'
    | 'plug-connected';
  readonly blocks: readonly DocBlock[];
}

export interface DocPage extends DocPageContent {
  readonly title: string;
  readonly summary: string;
}
