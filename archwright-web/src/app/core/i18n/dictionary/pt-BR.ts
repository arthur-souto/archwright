import type { MessageKey } from './keys';
import { COMMON } from './pt-BR/common';
import { SHELL } from './pt-BR/shell';
import { DASHBOARD } from './pt-BR/dashboard';
import { BUILDER } from './pt-BR/builder';
import { HISTORY } from './pt-BR/history';
import { STARTED } from './pt-BR/started';
import { ABOUT } from './pt-BR/about';
import { DOCS } from './pt-BR/docs';

export const PT_BR: Readonly<Record<MessageKey, string>> = {
  ...COMMON,
  ...SHELL,
  ...DASHBOARD,
  ...BUILDER,
  ...HISTORY,
  ...STARTED,
  ...ABOUT,
  ...DOCS,
};
