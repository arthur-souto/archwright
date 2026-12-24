import { DICTIONARIES } from '@core/i18n/dictionary';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import type { Locale } from '@core/i18n/locale';
import type { DocPage, DocPageContent } from './doc.model';
import { DOC_PAGES_EN } from './docs-content.en';
import { DOC_PAGES_PT_BR } from './docs-content.pt-BR';

const CONTENT: Readonly<Record<Locale, readonly DocPageContent[]>> = {
  en: DOC_PAGES_EN,
  'pt-BR': DOC_PAGES_PT_BR,
};

const CACHE = new Map<Locale, readonly DocPage[]>();

export function docPages(locale: Locale): readonly DocPage[] {
  const cached = CACHE.get(locale);

  if (cached) {
    return cached;
  }

  const dictionary = DICTIONARIES[locale];
  const pages = CONTENT[locale].map((page): DocPage => ({
    ...page,
    title: dictionary[`docs.title.${page.slug}` as MessageKey],
    summary: dictionary[`docs.summary.${page.slug}` as MessageKey],
  }));

  CACHE.set(locale, pages);

  return pages;
}

export function findDocPage(slug: string | null, locale: Locale): DocPage | null {
  return docPages(locale).find((page) => page.slug === slug) ?? null;
}
