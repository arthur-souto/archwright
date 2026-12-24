import { COMMON } from './en/common';
import { SHELL } from './en/shell';
import { DASHBOARD } from './en/dashboard';
import { BUILDER } from './en/builder';
import { HISTORY } from './en/history';
import { STARTED } from './en/started';
import { ABOUT } from './en/about';
import { DOCS } from './en/docs';

export const EN = {
  ...COMMON,
  ...SHELL,
  ...DASHBOARD,
  ...BUILDER,
  ...HISTORY,
  ...STARTED,
  ...ABOUT,
  ...DOCS,
} as const;
