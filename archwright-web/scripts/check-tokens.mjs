import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const tokensDir = new URL('../src/styles/tokens/', import.meta.url).pathname;
const srcDir = new URL('../src/', import.meta.url).pathname;

const tokenFiles = readdirSync(tokensDir).filter((name) => name.endsWith('.token.css'));
const defined = new Set();
const declaration = /^\s*(--aw-[a-z0-9-]+)\s*:/gm;

for (const file of tokenFiles) {
  for (const match of readFileSync(join(tokensDir, file), 'utf8').matchAll(declaration)) {
    defined.add(match[1]);
  }
}

function block(css, selector) {
  const start = css.indexOf(selector);
  const open = css.indexOf('{', start);
  const close = css.indexOf('\n}', open);

  return css.slice(open + 1, close);
}

function names(css) {
  return new Set([...css.matchAll(declaration)].map((match) => match[1]));
}

const semantic = readFileSync(join(tokensDir, 'color-semantic.token.css'), 'utf8');
const light = names(block(semantic, ':root,'));
const dark = names(block(semantic, "[data-theme='dark']"));
const errors = [];

for (const name of light) {
  if (!dark.has(name)) {
    errors.push(`${name} existe no tema claro e não no escuro`);
  }
}

for (const name of dark) {
  if (!light.has(name)) {
    errors.push(`${name} existe no tema escuro e não no claro`);
  }
}

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const primitives = /var\((--aw-(?:amber|graphite|green|red|blue|yellow|black|white)-[a-z0-9-]+)\)/g;

for (const file of walk(srcDir).filter((path) => /\.(css|html|ts)$/.test(path))) {
  const content = readFileSync(file, 'utf8');
  const isToken = file.endsWith('.token.css');

  for (const match of content.matchAll(/var\((--aw-[a-z0-9-]+)/g)) {
    if (!defined.has(match[1])) {
      errors.push(`${file.replace(srcDir, 'src/')}: ${match[1]} não existe nos tokens`);
    }
  }

  if (!isToken) {
    for (const match of content.matchAll(primitives)) {
      errors.push(`${file.replace(srcDir, 'src/')}: ${match[1]} é um token primitivo; use o semântico`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`tokens ok: ${String(defined.size)} definidos, claro e escuro com ${String(light.size)} tokens semânticos`);
