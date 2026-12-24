import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(
  new URL(
    '../../archwright-desktop/src/main/resources/io/github/arthursouto/archwright/desktop/messages_pt_BR.properties',
    import.meta.url,
  ),
);
const overridesSource = fileURLToPath(new URL('./messages.web.properties', import.meta.url));
const englishSource = fileURLToPath(new URL('./messages.en.properties', import.meta.url));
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
  'versions.origin.CACHE',
  'versions.origin.EMBEDDED',
  'versions.origin.REMOTE',
  'versions.origin.STALE_CACHE',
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

const overrides = parse(readFileSync(overridesSource, 'utf8'));
const problems = [];

for (const [key, value] of Object.entries(overrides)) {
  if (!(key in picked)) {
    problems.push(`${key}: não existe nas mensagens do desktop usadas pelo site.`);
  } else if (picked[key] === value) {
    problems.push(`${key}: o texto é igual ao do desktop, remova a substituição.`);
  } else {
    picked[key] = value;
  }
}

if (problems.length > 0) {
  console.error(`messages.web.properties tem substituições inválidas:\n${problems.join('\n')}`);
  process.exit(1);
}

const english = parse(readFileSync(englishSource, 'utf8'));
const englishProblems = [];

function placeholders(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(',');
}

for (const key of Object.keys(picked)) {
  if (!(key in english)) {
    englishProblems.push(`${key}: falta em messages.en.properties.`);
  } else if (placeholders(english[key]) !== placeholders(picked[key])) {
    englishProblems.push(`${key}: os marcadores {..} do inglês diferem do português.`);
  }
}

for (const key of Object.keys(english)) {
  if (!(key in picked)) {
    englishProblems.push(`${key}: existe em messages.en.properties, mas não no português.`);
  }
}

if (englishProblems.length > 0) {
  console.error(`messages.en.properties está fora de sincronia:\n${englishProblems.join('\n')}`);
  process.exit(1);
}

const sorted = (entries) =>
  Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)));
const catalog = { en: sorted(english), 'pt-BR': sorted(picked) };
const output = `${JSON.stringify(catalog, null, 2)}\n`;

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

  console.log(`mensagens ok: ${String(Object.keys(picked).length)} chaves por idioma`);
} else {
  writeFileSync(target, output);
  console.log(`mensagens geradas: ${String(Object.keys(picked).length)} chaves por idioma`);
}
