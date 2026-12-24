import { describe, expect, it } from 'vitest';
import { fileIcon, fileKind } from './file-kind';

describe('tipo de arquivo na prévia', () => {
  it('separa código, build e configuração', () => {
    expect(fileKind('pedido-api/src/main/java/com/acme/App.java')).toBe('source');
    expect(fileKind('pedido-api/pom.xml')).toBe('build');
    expect(fileKind('pedido-api/mvnw')).toBe('build');
    expect(fileKind('pedido-api/src/main/resources/application.yml')).toBe('config');
    expect(fileKind('pedido-api/README.md')).toBe('config');
    expect(fileKind('pedido-api/.gitignore')).toBe('config');
    expect(fileKind('pedido-api/.github/workflows/ci.yml')).toBe('config');
  });

  it('código usa o ícone de código e o resto usa o de documento', () => {
    expect(fileIcon('src/App.java')).toBe('code');
    expect(fileIcon('pom.xml')).toBe('document');
  });
});
