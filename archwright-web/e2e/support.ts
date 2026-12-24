import { PREVIEW_RESPONSE } from './fixtures';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect } from '@playwright/test';

export async function setLocale(page: Page, locale: 'en' | 'pt-BR'): Promise<void> {
  await page.addInitScript((value) => {
    if (window.localStorage.getItem('aw.locale') === null) {
      window.localStorage.setItem('aw.locale', value);
    }
  }, locale);
}

export async function mockApi(
  page: Page,
  options: { delayMs?: number; status?: number; locale?: 'en' | 'pt-BR' } = {},
): Promise<void> {
  await setLocale(page, options.locale ?? 'pt-BR');

  await page.route('**/health', async (route) => {
    if (options.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }

    await route.fulfill({
      status: options.status ?? 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'UP' }),
    });
  });
}

export async function setTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((value) => {
    if (window.localStorage.getItem('aw.theme') === null) {
      window.localStorage.setItem('aw.theme', value);
    }
  }, theme);
}

export async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== 'running'),
  );

  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(' ')),
  }));

  expect(summary).toEqual([]);
}

export interface ProjectApiMock {
  readonly previewBodies: unknown[];
  readonly generateBodies: unknown[];
  previewCalls(): number;
  generateCalls(): number;
}

export interface ProjectApiOptions {
  readonly previewStatuses?: readonly number[];
  readonly previewDelayMs?: number;
  readonly generateDelayMs?: number;
  readonly generateStatus?: number;
  readonly generateStatuses?: readonly number[];
  readonly generateBody?: unknown;
}

export async function mockProjectApi(
  page: Page,
  options: ProjectApiOptions = {},
): Promise<ProjectApiMock> {
  const previewBodies: unknown[] = [];
  const generateBodies: unknown[] = [];
  let previewCalls = 0;
  let generateCalls = 0;

  await page.route('**/api/projects/preview', async (route) => {
    const status = options.previewStatuses?.[previewCalls] ?? 200;
    previewCalls += 1;
    previewBodies.push(route.request().postDataJSON());

    if (options.previewDelayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.previewDelayMs));
    }

    if (status === 502 || status === 504 || status === 5030) {
      await route.fulfill({
        status: status === 5030 ? 503 : status,
        contentType: 'text/html',
        body: '<html><body>Service starting</body></html>',
      });
      return;
    }

    if (status === 503) {
      await route.fulfill({
        status,
        headers: { 'Retry-After': '1' },
        contentType: 'application/problem+json',
        body: JSON.stringify({ code: 'BUSY', status: 503 }),
      });
      return;
    }

    await route.fulfill({
      status,
      contentType: status === 200 ? 'application/json' : 'application/problem+json',
      body: JSON.stringify(status === 200 ? PREVIEW_RESPONSE : { code: 'INTERNAL_ERROR' }),
    });
  });

  await page.route('**/api/projects/generate', async (route) => {
    generateBodies.push(route.request().postDataJSON());

    if (options.generateDelayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.generateDelayMs));
    }

    const status = options.generateStatuses?.[generateCalls] ?? options.generateStatus ?? 200;
    generateCalls += 1;

    if (status === 502 || status === 504) {
      await route.fulfill({
        status,
        contentType: 'text/html',
        body: '<html><body>Service starting</body></html>',
      });
      return;
    }

    if (status !== 200) {
      await route.fulfill({
        status,
        contentType: 'application/problem+json',
        body: JSON.stringify(options.generateBody ?? { code: 'INTERNAL_ERROR' }),
      });
      return;
    }

    const body = (route.request().postDataJSON() as { artifactId: string }).artifactId;

    await route.fulfill({
      status: 200,
      contentType: 'application/zip',
      headers: { 'Content-Disposition': `attachment; filename="${body}.zip"` },
      body: Buffer.from('PK\u0005\u0006'),
    });
  });

  return {
    previewBodies,
    generateBodies,
    previewCalls: () => previewCalls,
    generateCalls: () => generateCalls,
  };
}

export async function showFullView(page: Page): Promise<void> {
  const option = page.getByRole('button', { name: 'Visualização completa' });

  await option.waitFor();

  if ((await option.getAttribute('aria-pressed')) !== 'true') {
    await option.click();
  }
}

export async function fillRequired(page: Page): Promise<void> {
  await showFullView(page);
  await page.getByLabel('Artifact').fill('pedido-api');
  await page.getByLabel('Group').fill('com.acme');
  await page.getByLabel('Módulos').fill('pedidos');
}

export async function showPreview(page: Page): Promise<void> {
  const tab = page.getByRole('tab', { name: 'Prévia' });

  if ((await tab.count()) > 0) {
    await tab.click();
  }
}

export async function showForm(page: Page): Promise<void> {
  const tab = page.getByRole('tab', { name: 'Formulário' });

  if ((await tab.count()) > 0) {
    await tab.click();
  }
}

export async function advanceClockUntil(
  page: Page,
  isDone: () => Promise<boolean>,
  maxSeconds = 200,
): Promise<void> {
  for (let second = 0; second < maxSeconds; second++) {
    if (await isDone()) {
      return;
    }

    await page.clock.runFor(1000);
    await page.waitForTimeout(20);
  }

  throw new Error('A condição não apareceu mesmo avançando o relógio.');
}
