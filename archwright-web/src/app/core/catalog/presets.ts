import type { MessageKey } from '@core/i18n/dictionary/keys';

export interface Preset {
  readonly id: string;
  readonly title: MessageKey;
  readonly description: MessageKey;
  readonly architectureStyle: string;
  readonly kit: string;
  readonly dependencies: readonly string[];
  readonly extras: readonly string[];
}

const BASIC_DEPENDENCIES = ['web', 'validation', 'actuator', 'jpa', 'flyway', 'lombok'] as const;

export const PRESETS: readonly Preset[] = [
  {
    id: 'modular-basic',
    title: 'preset.modular-basic.title',
    description: 'preset.modular-basic.description',
    architectureStyle: 'HEXAGONAL_MODULAR',
    kit: 'BASIC',
    dependencies: BASIC_DEPENDENCIES,
    extras: [],
  },
  {
    id: 'layered-basic',
    title: 'preset.layered-basic.title',
    description: 'preset.layered-basic.description',
    architectureStyle: 'HEXAGONAL_LAYERED',
    kit: 'BASIC',
    dependencies: BASIC_DEPENDENCIES,
    extras: [],
  },
  {
    id: 'api-minimal',
    title: 'preset.api-minimal.title',
    description: 'preset.api-minimal.description',
    architectureStyle: 'HEXAGONAL_LAYERED',
    kit: 'NONE',
    dependencies: ['web', 'validation', 'actuator'],
    extras: [],
  },
];
