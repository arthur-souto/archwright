import type { Violation } from './api.model';
import { fieldOf, firstInvalidField, groupByField } from './violations';

function violation(field: string, code = 'X'): Violation {
  return { code, field, params: {} };
}

describe('violations', () => {
  it('o campo de uma violação de item da lista é o da lista', () => {
    expect(fieldOf(violation('modules[2]'))).toBe('modules');
    expect(fieldOf(violation('artifactId'))).toBe('artifactId');
  });

  it('agrupa por campo', () => {
    const groups = groupByField([
      violation('modules[0]'),
      violation('artifactId'),
      violation('modules[1]'),
    ]);

    expect(Object.keys(groups).sort()).toEqual(['artifactId', 'modules']);
    expect(groups['modules']).toHaveLength(2);
  });

  it('o primeiro campo inválido segue a ordem do formulário, não a da resposta', () => {
    expect(
      firstInvalidField([violation('javaVersion'), violation('groupId'), violation('modules')]),
    ).toBe('groupId');
    expect(firstInvalidField([violation('campoNovo')])).toBe('campoNovo');
    expect(firstInvalidField([])).toBeNull();
  });
});
