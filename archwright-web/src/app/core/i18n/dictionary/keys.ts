import type { EN } from './en';

export type MessageKey = keyof typeof EN;

type PluralSuffix = 'one' | 'other';

export type PluralKey = MessageKey extends infer Key
  ? Key extends `${infer Base}.${PluralSuffix}`
    ? Base
    : never
  : never;
