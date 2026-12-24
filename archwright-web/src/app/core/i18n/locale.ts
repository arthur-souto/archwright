export type Locale = 'en' | 'pt-BR';

export const LOCALES: readonly Locale[] = ['en', 'pt-BR'];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_STORAGE_KEY = 'aw.locale';

export function parseLocale(value: string | null | undefined): Locale {
  return value === 'en' || value === 'pt-BR' ? value : DEFAULT_LOCALE;
}
