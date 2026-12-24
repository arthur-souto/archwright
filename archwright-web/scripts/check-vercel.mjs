import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { match } from 'path-to-regexp';

const root = fileURLToPath(new URL('..', import.meta.url));
const config = JSON.parse(readFileSync(`${root}vercel.json`, 'utf8'));
const apiOrigin = 'https://archwright-api.onrender.com';
const problems = [];

function expect(condition, message) {
  if (!condition) {
    problems.push(message);
  }
}

function sourceMatches(source, path) {
  return match(source, { decode: decodeURIComponent })(path) !== false;
}

function firstRewrite(path) {
  return config.rewrites.find((rewrite) => sourceMatches(rewrite.source, path));
}

function headersFor(path) {
  const found = {};

  for (const rule of config.headers) {
    if (sourceMatches(rule.source, path)) {
      for (const header of rule.headers) {
        found[header.key] = [...(found[header.key] ?? []), header.value];
      }
    }
  }

  return found;
}

expect(
  config.rewrites[0]?.destination === `${apiOrigin}/api/:path*`,
  'o rewrite de /api/* deve apontar para a API, mantendo o caminho.',
);
expect(
  sourceMatches('/api/:path*', '/api/projects/generate') &&
    config.rewrites[0]?.source === '/api/:path*',
  'o rewrite de /api/* deve ser o primeiro, antes do fallback.',
);
expect(
  firstRewrite('/health')?.destination === `${apiOrigin}/health`,
  '/health deve ir para a API.',
);
expect(
  firstRewrite('/docs/visao-geral')?.destination === '/index.html',
  'rotas da SPA devem cair em /index.html.',
);
expect(
  firstRewrite('/projetos/novo')?.destination === '/index.html',
  '/projetos/novo deve cair em /index.html.',
);
expect(config.rewrites.at(-1)?.source === '/(.*)', 'o fallback da SPA deve ser a última regra.');
expect(
  config.rewrites.every(
    (rewrite) =>
      !rewrite.destination.startsWith('http') || rewrite.destination.startsWith(apiOrigin),
  ),
  'só a API pode ser destino externo.',
);

const csp = (headersFor('/')['Content-Security-Policy'] ?? [''])[0];
const scriptSrc = /script-src ([^;]*)/.exec(csp)?.[1] ?? '';
expect(csp !== '', 'falta o Content-Security-Policy.');
expect(
  !scriptSrc.includes("'unsafe-inline'") && !scriptSrc.includes("'unsafe-eval'"),
  'script-src não pode ter unsafe-inline nem unsafe-eval.',
);
expect(/default-src 'self'/.test(csp), "o CSP deve começar de default-src 'self'.");
expect(
  /frame-ancestors 'none'/.test(csp) && /object-src 'none'/.test(csp),
  'o CSP deve bloquear frames e objetos.',
);
expect(
  !/https?:\/\//.test(csp),
  'o CSP não deve liberar origens externas: o navegador só fala com o próprio domínio.',
);

for (const required of [
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'Strict-Transport-Security',
]) {
  expect(
    headersFor('/')[required]?.length === 1,
    `falta o cabeçalho ${required}, ou ele aparece mais de uma vez.`,
  );
}

const dist = `${root}dist/archwright-web/browser`;
let files = [];

try {
  files = readdirSync(dist);
} catch {
  console.log('dist não encontrado: conferindo só as regras de caminho, sem os arquivos do build.');
}

const immutable = (path) =>
  (headersFor(path)['Cache-Control'] ?? []).includes('public, max-age=31536000, immutable');

for (const file of files) {
  const hashed = /^(main|chunk|styles)-[\w-]+\.(js|css)$/.test(file);

  if (/\.(js|css)$/.test(file)) {
    expect(
      immutable(`/${file}`) === hashed,
      `${file}: cache longo ${hashed ? 'faltando' : 'indevido'}.`,
    );
  }
}

for (const path of [
  '/index.html',
  '/',
  '/theme-init.js',
  '/favicon.png',
  '/fonts/ibm-plex-sans-latin-400-normal.woff2',
  '/docs/visao-geral',
  '/api/projects/preview',
]) {
  expect(!immutable(path), `${path} não pode ter cache imutável.`);
}

expect(
  immutable('/main-NMNNX7BA.js') &&
    immutable('/chunk-8JjY2od-.js') &&
    immutable('/styles-KK4P52S7.css'),
  'arquivos com hash devem ter cache imutável.',
);

if (files.length > 0) {
  const index = readFileSync(`${dist}/index.html`, 'utf8');
  expect(
    !/<script>/.test(index) && !/\son[a-z]+=/.test(index),
    'o index.html não pode ter script nem evento inline, por causa do CSP.',
  );
  expect(!/<style/.test(index), 'o index.html não pode ter <style> inline.');
}

if (problems.length > 0) {
  console.error(`vercel.json com problemas:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

console.log('vercel.json ok');
