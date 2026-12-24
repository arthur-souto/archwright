import type { MessageKey } from '@core/i18n/dictionary/keys';

export const DOC_SLUGS = [
  'visao-geral',
  'estilos-de-arquitetura',
  'fitness-functions',
  'dependencias',
  'logs-json',
  'banner',
  'api',
  'perguntas-frequentes',
] as const;

export type DocSlug = (typeof DOC_SLUGS)[number];

export function isDocSlug(value: string | null | undefined): value is DocSlug {
  return DOC_SLUGS.some((slug) => slug === value);
}

export function docTitleKey(slug: string | null | undefined): MessageKey | null {
  return isDocSlug(slug) ? (`docs.title.${slug}` as MessageKey) : null;
}
