import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { englishPackageDescription } from './package-description';
import { EN_PACKAGE_DESCRIPTIONS } from './package-descriptions.en';

const ENGINE = join(process.cwd(), '../archwright-engine/src/main');
const TEMPLATES = join(ENGINE, 'resources/archwright/templates');
const FILE_PLANNER = join(
  ENGINE,
  'java/io/github/arthursouto/archwright/engine/application/usecase/FilePlanner.java',
);

interface Manifest {
  readonly style?: string;
  readonly packages?: readonly { readonly package: string }[];
}

function manifestKeys(): ReadonlyMap<string, readonly string[]> {
  const keys = new Map<string, readonly string[]>();

  for (const directory of readdirSync(TEMPLATES, { recursive: true, encoding: 'utf8' })) {
    if (!directory.endsWith('manifest.yaml')) {
      continue;
    }

    const manifest = parse(readFileSync(join(TEMPLATES, directory), 'utf8')) as Manifest;
    const packages = manifest.packages ?? [];

    if (packages.length > 0) {
      keys.set(
        manifest.style ?? directory,
        packages.map((entry) => entry.package.replace(/\{\{(\w+)\.name\}\}/g, '{$1}')),
      );
    }
  }

  return keys;
}

function filePlannerKeys(): readonly string[] {
  const source = readFileSync(FILE_PLANNER, 'utf8');
  const descriptions = [...source.matchAll(/String (\w*DESCRIPTION) =/g)].map((match) => match[1]);
  const suffix = /ARCHITECTURE_PACKAGE_SUFFIX = "\.([\w.]+)"/.exec(source)?.[1];

  expect(descriptions).toEqual(['ARCHITECTURE_DESCRIPTION']);
  expect(suffix).toBeDefined();

  return suffix === undefined ? [] : [suffix];
}

describe('descrições dos pacotes em inglês', () => {
  it('cobrem exatamente os pacotes de cada manifest.yaml e do FilePlanner', () => {
    const planner = filePlannerKeys();
    const expected = Object.fromEntries(
      [...manifestKeys()].map(([style, keys]) => [style, [...keys, ...planner].sort()]),
    );
    const translated = Object.fromEntries(
      Object.entries(EN_PACKAGE_DESCRIPTIONS).map(([style, entries]) => [
        style,
        Object.keys(entries).sort(),
      ]),
    );

    expect(translated).toEqual(expected);
  });

  it('o mesmo caminho muda de texto conforme o estilo', () => {
    expect(englishPackageDescription('HEXAGONAL_MODULAR', 'order-api', 'pedidos.domain')).toContain(
      'of the pedidos module',
    );
    expect(englishPackageDescription('HEXAGONAL_LAYERED', 'order-api', 'domain')).toContain(
      'Domain layer',
    );
  });

  it('preenche o artefato, o módulo e o agregado', () => {
    expect(englishPackageDescription('HEXAGONAL_LAYERED', 'order-api', '')).toBe(
      'Root of the order-api project.',
    );
    expect(englishPackageDescription('HEXAGONAL_MODULAR', 'order-api', 'item_pedido')).toMatch(
      /^ItemPedido module/,
    );
    expect(
      englishPackageDescription('HEXAGONAL_LAYERED', 'order-api', 'domain.model.pedido'),
    ).toMatch(/^Pedido aggregate/);
  });

  it('não inventa texto para estilo ou pacote desconhecido', () => {
    expect(englishPackageDescription('CLEAN', 'order-api', 'domain')).toBeNull();
    expect(englishPackageDescription('HEXAGONAL_MODULAR', 'order-api', 'shared.novo')).toBeNull();
    expect(englishPackageDescription('HEXAGONAL_LAYERED', 'order-api', 'constructor')).toBeNull();
  });
});
