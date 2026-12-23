import type { IconName } from '@shared/ui/icon/icons.generated';

export type FileKind = 'source' | 'build' | 'config';

const BUILD_FILES = ['pom.xml', 'mvnw', 'mvnw.cmd'];
const CONFIG_EXTENSIONS = ['yml', 'yaml', 'properties', 'md', 'txt', 'xml', 'json', 'gitignore'];

export function fileKind(path: string): FileKind {
  const name = path.split('/').pop() ?? path;

  if (BUILD_FILES.includes(name)) {
    return 'build';
  }

  const extension = name.includes('.') ? (name.split('.').pop() ?? '') : '';

  return CONFIG_EXTENSIONS.includes(extension) || name.startsWith('.') ? 'config' : 'source';
}

export function fileIcon(path: string): IconName {
  return fileKind(path) === 'source' ? 'code' : 'document';
}
