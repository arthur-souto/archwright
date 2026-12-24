import type { Locale } from '../locale';
import { EN } from './en';
import type { MessageKey } from './keys';
import { PT_BR } from './pt-BR';

export const DICTIONARIES: Readonly<Record<Locale, Readonly<Record<MessageKey, string>>>> = {
  en: EN,
  'pt-BR': PT_BR,
};
