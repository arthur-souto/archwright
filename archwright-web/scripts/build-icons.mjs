import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(require.resolve('@fluentui/svg-icons/package.json'));

const names = [
  'add', 'apps', 'arrow_clockwise', 'arrow_download', 'arrow_right', 'book', 'brightness_high', 'checkmark_circle',
  'chevron_down', 'chevron_right', 'code', 'copy', 'cube', 'delete', 'dismiss', 'document', 'error_circle', 'folder',
  'globe', 'history', 'home', 'info', 'library', 'navigation', 'open', 'panel_left', 'plug_connected', 'rocket',
  'search', 'text_bullet_list', 'warning', 'weather_moon', 'weather_sunny',
];

const entries = names.map((name) => {
  const svg = readFileSync(join(root, 'icons', `${name}_20_regular.svg`), 'utf8');
  const paths = [...svg.matchAll(/<path[^>]* d="([^"]+)"/g)].map((match) => match[1]);

  if (paths.length === 0) {
    throw new Error(`Ícone sem path: ${name}`);
  }

  return `  '${name.replaceAll('_', '-')}': ${JSON.stringify(paths)},`;
});

const content = `export const ICON_PATHS = {\n${entries.join('\n')}\n} as const satisfies Record<string, readonly string[]>;\n\nexport type IconName = keyof typeof ICON_PATHS;\n`;

writeFileSync(new URL('../src/app/shared/ui/icon/icons.generated.ts', import.meta.url), content);
console.log(`${names.length} ícones gerados`);
