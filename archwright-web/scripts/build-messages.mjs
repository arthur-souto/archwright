import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(
  new URL(
    '../../archwright-desktop/src/main/resources/io/github/arthursouto/archwright/desktop/messages_pt_BR.properties',
    import.meta.url,
  ),
);
const target = fileURLToPath(
  new URL('../src/app/core/messages/messages.generated.json', import.meta.url),
);

const PREFIXES = [
  'violation.',
  'warning.',
  'rule.',
  'project.',
  'versions.',
  'dependencies.',
  'extra.',
  'tree.',
  'export.preview.',
];

const EXCLUDED = new Set([
  'violation.DESTINATION_NOT_FOUND',
  'violation.DESTINATION_NOT_WRITABLE',
  'violation.TARGET_EXISTS',
  'violation.TARGET_NOT_EMPTY',
  'warning.VERSIONS_OFFLINE',
  'versions.loading',
  'versions.failed',
  'tree.help',
  'tree.empty',
  'tree.stale',
  'tree.totals',
  'tree.detail.none',
  'tree.detail.package',
  'tree.detail.file',
]);

function parse(text) {
  const entries = {};

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('!')) {
      continue;
    }

    const index = line.indexOf('=');

    if (index < 0) {
      continue;
    }

    entries[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }

  return entries;
}

const all = parse(readFileSync(source, 'utf8'));
const picked = {};

for (const key of Object.keys(all).sort()) {
  if (PREFIXES.some((prefix) => key.startsWith(prefix)) && !EXCLUDED.has(key)) {
    picked[key] = all[key];
  }
}

const output = `${JSON.stringify(picked, null, 2)}\n`;

if (process.argv.includes('--check')) {
  let current = '';

  try {
    current = readFileSync(target, 'utf8');
  } catch {
    current = '';
  }

  if (current !== output) {
    console.error(
      'messages.generated.json está desatualizado. Rode "npm run messages" e commite o resultado.',
    );
    process.exit(1);
  }

  console.log(`mensagens ok: ${String(Object.keys(picked).length)} chaves`);
} else {
  writeFileSync(target, output);
  console.log(`mensagens geradas: ${String(Object.keys(picked).length)} chaves`);
}
