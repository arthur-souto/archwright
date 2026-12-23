import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { match } from 'path-to-regexp';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist/archwright-web/browser');
const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const port = Number(process.argv[2] ?? 4310);
const apiTarget = new URL(process.env['API_TARGET'] ?? 'http://localhost:8080');

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json']);
const compressed = new Map();

function encode(file, accepted) {
  const encoding = accepted.includes('br') ? 'br' : accepted.includes('gzip') ? 'gzip' : null;

  if (encoding === null || !COMPRESSIBLE.has(extname(file))) {
    return null;
  }

  const key = `${encoding}:${file}`;

  if (!compressed.has(key)) {
    const raw = readFileSync(file);
    compressed.set(key, encoding === 'br' ? brotliCompressSync(raw) : gzipSync(raw));
  }

  return { encoding, body: compressed.get(key) };
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

function applies(source, path) {
  return match(source, { decode: decodeURIComponent })(path) !== false;
}

function headersFor(path) {
  const found = {};

  for (const rule of config.headers) {
    if (applies(rule.source, path)) {
      for (const header of rule.headers) {
        found[header.key] = header.value;
      }
    }
  }

  return found;
}

function fileFor(path) {
  const candidate = normalize(join(dist, path === '/' ? 'index.html' : path));

  return candidate.startsWith(dist) && existsSync(candidate) && statSync(candidate).isFile()
    ? candidate
    : null;
}

function proxy(request, response) {
  const upstream = httpRequest(
    {
      host: apiTarget.hostname,
      port: apiTarget.port,
      method: request.method,
      path: request.url,
      headers: { ...request.headers, host: apiTarget.host },
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );

  upstream.on('error', () => {
    response.writeHead(502, { 'Content-Type': 'text/plain' });
    response.end('API indisponível');
  });
  request.pipe(upstream);
}

createServer((request, response) => {
  const path = new URL(request.url ?? '/', 'http://localhost').pathname;
  const file = fileFor(path);

  if (file === null && (path.startsWith('/api/') || path === '/health')) {
    proxy(request, response);
    return;
  }

  const served = file ?? join(dist, 'index.html');
  const headers = {
    'Content-Type': TYPES[extname(served)] ?? 'application/octet-stream',
    Vary: 'Accept-Encoding',
    ...headersFor(path),
  };
  const packed = encode(served, String(request.headers['accept-encoding'] ?? ''));

  if (packed === null) {
    response.writeHead(200, headers);
    createReadStream(served).pipe(response);
    return;
  }

  response.writeHead(200, { ...headers, 'Content-Encoding': packed.encoding });
  response.end(packed.body);
}).listen(port, () => {
  console.log(`dist em http://localhost:${String(port)}`);
});
