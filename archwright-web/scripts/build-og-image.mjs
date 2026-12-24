import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const WIDTH = 1200;
const HEIGHT = 627;
const root = new URL('..', import.meta.url);

const read = (path) => readFileSync(new URL(path, root), 'utf8');
const base64 = (path) => readFileSync(new URL(path, root)).toString('base64');

const tokens = ['color-primitive', 'color-semantic', 'typography', 'spacing', 'radius']
  .map((name) => read(`src/styles/tokens/${name}.token.css`))
  .join('\n');

const fonts = [400, 600]
  .map(
    (weight) => `@font-face {
      font-family: 'IBM Plex Sans';
      font-weight: ${String(weight)};
      src: url(data:font/woff2;base64,${base64(`public/fonts/ibm-plex-sans-latin-${String(weight)}-normal.woff2`)});
    }`,
  )
  .join('\n');

const html = `<!doctype html>
<html data-theme="dark">
  <style>
    ${fonts}
    ${tokens}
    body {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 40px;
      box-sizing: border-box;
      width: ${String(WIDTH)}px;
      height: ${String(HEIGHT)}px;
      margin: 0;
      padding: 0 96px;
      background: var(--aw-color-bg-page);
      color: var(--aw-color-text-default);
      font-family: var(--aw-font-family-sans);
    }
    header {
      display: flex;
      align-items: center;
      gap: 32px;
      font-size: 96px;
      font-weight: var(--aw-font-weight-semibold);
    }
    img {
      border-radius: 24px;
    }
    p {
      max-width: 880px;
      margin: 0;
      color: var(--aw-color-text-muted);
      font-size: 44px;
      line-height: 1.35;
    }
  </style>
  <body>
    <header>
      <img src="data:image/png;base64,${base64('public/brand/giraffe-192.png')}" width="144" height="144" alt="" />
      Archwright
    </header>
    <p>Spring Boot projects with hexagonal architecture that stays standing.</p>
  </body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });

await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL('public/og-image.png', root)) });
await browser.close();
