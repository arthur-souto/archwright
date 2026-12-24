import type { ArchitectureStyle } from '@core/catalog/catalog.model';
import type { ProjectChoices } from '@core/storage/history-entry.model';
import {
  type ProvisionalNames,
  parseModules,
  toPreviewRequest,
  toRequest,
} from './project-request';

const NAMES: ProvisionalNames = {
  artifactId: 'meu-projeto',
  groupId: 'com.empresa',
  module: 'modulo',
};

const MODULAR: ArchitectureStyle = {
  id: 'HEXAGONAL_MODULAR',
  label: 'Hexagonal modular',
  description: '',
  modulesLabel: 'Módulos',
  modulesRequired: true,
};

const LAYERED: ArchitectureStyle = { ...MODULAR, id: 'HEXAGONAL_LAYERED', modulesRequired: false };

function choices(overrides: Partial<ProjectChoices> = {}): ProjectChoices {
  return {
    artifactId: 'pedido-api',
    groupId: 'com.acme',
    basePackage: '',
    description: '',
    architectureStyle: 'HEXAGONAL_MODULAR',
    modules: ['pedidos'],
    bootVersion: '4.2.1',
    javaVersion: '25',
    kit: 'NONE',
    dependencies: ['web'],
    extras: [],
    fitnessFunctions: true,
    bannerText: '',
    ...overrides,
  };
}

describe('parseModules', () => {
  it('separa por vírgula, tira espaços e descarta vazios', () => {
    expect(parseModules(' pedidos , pagamentos,, ')).toEqual(['pedidos', 'pagamentos']);
    expect(parseModules('')).toEqual([]);
  });
});

describe('toRequest', () => {
  it('apara os textos e mantém o resto', () => {
    const request = toRequest(
      choices({ artifactId: ' pedido-api ', bannerText: '  arthur  ', modules: [' a ', ''] }),
    );

    expect(request.artifactId).toBe('pedido-api');
    expect(request.bannerText).toBe('arthur');
    expect(request.modules).toEqual(['a']);
    expect(request.fitnessFunctions).toBe(true);
  });
});

describe('toPreviewRequest', () => {
  it('com tudo preenchido não é provisório', () => {
    const preview = toPreviewRequest(choices(), MODULAR, NAMES);

    expect(preview.provisional).toBe(false);
    expect(preview.request.artifactId).toBe('pedido-api');
  });

  it('completa só o que falta, e marca como provisório', () => {
    const preview = toPreviewRequest(
      choices({ artifactId: '', groupId: '', modules: [] }),
      MODULAR,
      NAMES,
    );

    expect(preview.provisional).toBe(true);
    expect(preview.request.artifactId).toBe('meu-projeto');
    expect(preview.request.groupId).toBe('com.empresa');
    expect(preview.request.modules).toEqual(['modulo']);
  });

  it('usa os nomes provisórios do idioma', () => {
    const preview = toPreviewRequest(
      choices({ artifactId: '', groupId: '', modules: [] }),
      MODULAR,
      {
        artifactId: 'my-project',
        groupId: 'com.company',
        module: 'module',
      },
    );

    expect(preview.request.artifactId).toBe('my-project');
    expect(preview.request.groupId).toBe('com.company');
    expect(preview.request.modules).toEqual(['module']);
  });

  it('no estilo em camadas, sem módulos não é provisório', () => {
    const preview = toPreviewRequest(choices({ modules: [] }), LAYERED, NAMES);

    expect(preview.provisional).toBe(false);
    expect(preview.request.modules).toEqual([]);
  });

  it('não preenche valores que o usuário digitou, mesmo inválidos', () => {
    const preview = toPreviewRequest(choices({ artifactId: 'Pedido API' }), MODULAR, NAMES);

    expect(preview.request.artifactId).toBe('Pedido API');
  });
});
