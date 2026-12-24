export interface Preset {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly architectureStyle: string;
  readonly kit: string;
  readonly dependencies: readonly string[];
  readonly extras: readonly string[];
}

const BASIC_DEPENDENCIES = ['web', 'validation', 'actuator', 'jpa', 'flyway', 'lombok'] as const;

export const PRESETS: readonly Preset[] = [
  {
    id: 'modular-basic',
    title: 'Monólito modular',
    description:
      'Hexagonal modular com o kit Básico: Web, Validation, Actuator, JPA com PostgreSQL, Flyway e Lombok.',
    architectureStyle: 'HEXAGONAL_MODULAR',
    kit: 'BASIC',
    dependencies: BASIC_DEPENDENCIES,
    extras: [],
  },
  {
    id: 'layered-basic',
    title: 'API em camadas',
    description: 'Hexagonal em camadas com o kit Básico, para uma API com um domínio só.',
    architectureStyle: 'HEXAGONAL_LAYERED',
    kit: 'BASIC',
    dependencies: BASIC_DEPENDENCIES,
    extras: [],
  },
  {
    id: 'api-minimal',
    title: 'API mínima, sem banco',
    description: 'Hexagonal em camadas com Web, Validation e Actuator, sem JPA nem banco de dados.',
    architectureStyle: 'HEXAGONAL_LAYERED',
    kit: 'NONE',
    dependencies: ['web', 'validation', 'actuator'],
    extras: [],
  },
];
