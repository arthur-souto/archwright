import AxeBuilder from '@axe-core/playwright';
import { type Page, expect } from '@playwright/test';

export async function mockApi(
  page: Page,
  options: { delayMs?: number; status?: number } = {},
): Promise<void> {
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
