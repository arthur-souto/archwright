import type { PreviewFile } from './api.model';
import { buildPackageTree } from './package-tree';

function file(path: string, description = ''): PreviewFile {
  return { path, lines: 10, description };
}

describe('buildPackageTree', () => {
  it('monta pacotes a partir de src/main/java e junta cadeias de uma pasta só', () => {
    const tree = buildPackageTree([
      file('pom.xml'),
      file('src/test/java/com/acme/AppTest.java'),
      file('src/main/java/com/acme/App.java'),
      file('src/main/java/com/acme/pedido/domain/package-info.java', 'Regras do pedido.'),
      file('src/main/java/com/acme/pedido/domain/Pedido.java'),
      file('src/main/java/com/acme/pedido/application/package-info.java', 'Casos de uso.'),
    ]);

    expect(tree).toHaveLength(1);
    const root = tree[0];

    expect(root?.name).toBe('com.acme');
    expect(root?.files).toBe(4);
    expect(root?.children.map((child) => child.name)).toEqual(['pedido']);

    const pedido = root?.children[0];

    expect(pedido?.children.map((child) => child.name)).toEqual(['domain', 'application']);
    expect(pedido?.children[0]?.description).toBe('Regras do pedido.');
    expect(pedido?.children[0]?.files).toBe(2);
  });

  it('ignora o que não é código Java principal e aceita lista vazia', () => {
    expect(buildPackageTree([])).toEqual([]);
    expect(
      buildPackageTree([file('README.md'), file('src/main/resources/application.yml')]),
    ).toEqual([]);
  });

  it('descreve cada pacote pelo caminho a partir do pacote base', () => {
    const paths: string[] = [];

    buildPackageTree(
      [
        file('src/main/java/com/acme/loja/package-info.java', 'Raiz.'),
        file('src/main/java/com/acme/loja/pedido/domain/package-info.java', 'Regras.'),
      ],
      (packagePath, original) => {
        paths.push(packagePath);

        return original;
      },
    );

    expect(paths).toEqual(['', 'pedido.domain']);
  });

  it('um pacote com descrição não é fundido com o filho', () => {
    const tree = buildPackageTree([
      file('src/main/java/com/package-info.java', 'Raiz.'),
      file('src/main/java/com/acme/App.java'),
    ]);

    expect(tree[0]?.name).toBe('com');
    expect(tree[0]?.children[0]?.name).toBe('acme');
  });
});
