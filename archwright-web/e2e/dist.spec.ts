import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations, fillRequired, mockApi, mockProjectApi } from './support';

test.describe('Build de produção com os cabeçalhos do vercel.json', () => {
  test('carrega sem violações de CSP e com tema, formulário e geração funcionando', async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (/content security policy|refused to/i.test(message.text())) {
        problems.push(message.text());
      }
    });
    page.on('pageerror', (error) => problems.push(error.message));
    await mockApi(page);
    await mockProjectApi(page);

    const response = await page.goto('/projetos/novo');
    const csp = response?.headers()['content-security-policy'] ?? '';
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(response?.headers()['x-content-type-options']).toBe('nosniff');

    await expect(page.getByRole('heading', { name: 'Novo projeto', level: 1 })).toBeVisible();
    await expect(page.getByText('API conectada')).toBeVisible();

    await page.getByRole('button', { name: /tema/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/);

    await fillRequired(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Gerar projeto' }).click();
    expect((await download).suggestedFilename()).toBe('pedido-api.zip');
    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();

    await expectNoAccessibilityViolations(page);
    expect(problems).toEqual([]);
  });

  test('uma rota profunda abre direto, pelo fallback da SPA', async ({ page }) => {
    await mockApi(page);

    await page.goto('/historico');

    await expect(page.getByRole('heading', { name: 'Histórico', level: 1 })).toBeVisible();
  });

  test('arquivos com hash recebem cache longo e o index.html não', async ({ request }) => {
    const index = await request.get('/');
    const html = await index.text();
    const script = /src="(main-[\w-]+\.js)"/.exec(html)?.[1] ?? '';
    const styles = /href="(styles-[\w-]+\.css)"/.exec(html)?.[1] ?? '';

    expect(script).not.toBe('');
    expect((await request.get(`/${script}`)).headers()['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
    expect((await request.get(`/${styles}`)).headers()['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(index.headers()['cache-control']).toBeUndefined();
    expect((await request.get('/theme-init.js')).headers()['cache-control']).toBeUndefined();
  });

  test('robots.txt é um arquivo de verdade, e não o index.html do fallback', async ({
    request,
  }) => {
    const response = await request.get('/robots.txt');

    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('User-agent: *');
  });
});
