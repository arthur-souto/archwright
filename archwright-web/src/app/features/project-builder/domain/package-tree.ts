import type { TreeNode } from '@shared/ui/tree/tree.component';
import type { PreviewFile } from './api.model';

const JAVA_ROOT = 'src/main/java/';
const PACKAGE_INFO = 'package-info.java';

interface MutableNode {
  readonly name: string;
  description: string;
  files: number;
  directFiles: number;
  readonly children: Map<string, MutableNode>;
}

function createNode(name: string): MutableNode {
  return { name, description: '', files: 0, directFiles: 0, children: new Map() };
}

function freeze(node: MutableNode): TreeNode {
  return collapse({
    name: node.name,
    description: node.description,
    files: node.files,
    children: [...node.children.values()].map(freeze),
    directFiles: node.directFiles,
  });
}

interface Frozen extends TreeNode {
  readonly directFiles: number;
}

function collapse(node: Frozen): TreeNode {
  const only = node.children.length === 1 ? node.children[0] : undefined;

  if (only && node.directFiles === 0 && node.description === '') {
    return {
      name: `${node.name}.${only.name}`,
      description: only.description,
      files: only.files,
      children: only.children,
    };
  }

  return {
    name: node.name,
    description: node.description,
    files: node.files,
    children: node.children,
  };
}

export type DescribePackage = (packagePath: string, original: string) => string;

function basePackageDepth(files: readonly PreviewFile[]): number {
  const depths = files
    .filter((file) => file.path.startsWith(JAVA_ROOT) && file.path.endsWith(`/${PACKAGE_INFO}`))
    .map((file) => file.path.slice(JAVA_ROOT.length).split('/').length - 1);

  return Math.min(...depths);
}

export function buildPackageTree(
  files: readonly PreviewFile[],
  describe: DescribePackage = (_, original) => original,
): readonly TreeNode[] {
  const root = createNode('');
  const baseDepth = basePackageDepth(files);

  for (const file of files) {
    if (!file.path.startsWith(JAVA_ROOT)) {
      continue;
    }

    const segments = file.path.slice(JAVA_ROOT.length).split('/');
    const fileName = segments.pop() ?? '';
    let current = root;

    for (const segment of segments) {
      let child = current.children.get(segment);

      if (!child) {
        child = createNode(segment);
        current.children.set(segment, child);
      }

      child.files += 1;
      current = child;
    }

    current.directFiles += 1;

    if (fileName === PACKAGE_INFO && file.description !== '') {
      current.description = describe(segments.slice(baseDepth).join('.'), file.description);
    }
  }

  return [...root.children.values()].map(freeze);
}
