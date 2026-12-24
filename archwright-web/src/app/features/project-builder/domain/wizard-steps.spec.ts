import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILL_MODE,
  WIZARD_STEPS,
  parseFillMode,
  progressPercent,
  stepIndexOfField,
  stepsWithErrors,
} from './wizard-steps';
import { FIELD_ORDER } from './violations';

describe('etapas do formulário', () => {
  it('o padrão é por etapas, e valores desconhecidos voltam para o padrão', () => {
    expect(DEFAULT_FILL_MODE).toBe('etapas');
    expect(parseFillMode(null)).toBe('etapas');
    expect(parseFillMode('qualquer')).toBe('etapas');
    expect(parseFillMode('completo')).toBe('completo');
    expect(parseFillMode('etapas')).toBe('etapas');
  });

  it('todo campo que a API valida pertence a exatamente uma etapa', () => {
    for (const field of FIELD_ORDER) {
      const owners = WIZARD_STEPS.filter((step) => step.fields.includes(field));

      expect(owners, field).toHaveLength(1);
    }
  });

  it('acha a etapa do campo, inclusive em caminhos como modules[0]', () => {
    expect(stepIndexOfField('artifactId')).toBe(0);
    expect(stepIndexOfField('modules[1]')).toBe(0);
    expect(stepIndexOfField('javaVersion')).toBe(1);
    expect(stepIndexOfField('extras')).toBe(2);
    expect(stepIndexOfField('fitnessFunctions')).toBe(3);
    expect(stepIndexOfField('desconhecido')).toBe(0);
  });

  it('marca só as etapas que têm erro', () => {
    expect([...stepsWithErrors(['groupId', 'bootVersion', 'artifactId'])].sort()).toEqual([0, 1]);
    expect(stepsWithErrors([]).size).toBe(0);
  });

  it('o progresso chega a 100% na última etapa', () => {
    expect(progressPercent(0, 4)).toBe(25);
    expect(progressPercent(3, 4)).toBe(100);
    expect(progressPercent(0, 0)).toBe(0);
  });
});
