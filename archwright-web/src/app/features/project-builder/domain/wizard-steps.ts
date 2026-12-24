import type { MessageKey } from '@core/i18n/dictionary/keys';
import { fieldOf } from './violations';

export type FillMode = 'etapas' | 'completo';

export interface WizardStep {
  readonly id: string;
  readonly label: MessageKey;
  readonly fields: readonly string[];
}

export const WIZARD_STEPS: readonly WizardStep[] = [
  {
    id: 'projeto',
    label: 'builder.step.projeto',
    fields: [
      'artifactId',
      'groupId',
      'basePackage',
      'description',
      'bannerText',
      'architectureStyle',
      'modules',
    ],
  },
  { id: 'versoes', label: 'builder.step.versoes', fields: ['bootVersion', 'javaVersion'] },
  {
    id: 'dependencias',
    label: 'builder.step.dependencias',
    fields: ['kit', 'dependencies', 'extras'],
  },
  { id: 'opcoes', label: 'builder.step.opcoes', fields: ['fitnessFunctions'] },
];

export const DEFAULT_FILL_MODE: FillMode = 'etapas';

export function parseFillMode(value: string | null): FillMode {
  return value === 'completo' || value === 'etapas' ? value : DEFAULT_FILL_MODE;
}

export function stepIndexOfField(field: string): number {
  const name = fieldOf({ code: '', field, params: {} });
  const index = WIZARD_STEPS.findIndex((step) => step.fields.includes(name));

  return index < 0 ? 0 : index;
}

export function stepsWithErrors(fields: readonly string[]): ReadonlySet<number> {
  return new Set(fields.map((field) => stepIndexOfField(field)));
}

export function progressPercent(index: number, total: number): number {
  return total <= 0 ? 0 : Math.round(((index + 1) / total) * 100);
}
