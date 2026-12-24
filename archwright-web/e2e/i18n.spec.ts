import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations, mockApi, mockProjectApi } from './support';

test.describe('Idioma', () => {
  test('abre em inglês por padrão', async ({ page }) => {
    await mockApi(page, { locale: 'en' });
    await page.goto('/');

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
    await expect(page).toHaveTitle('Dashboard · Archwright');
    await expectNoAccessibilityViolations(page);
  });

  test('troca para português, guarda a escolha e mantém depois de recarregar', async ({ page }) => {
    await mockApi(page, { locale: 'en' });
    await page.goto('/');

    await page.getByRole('button', { name: 'PT, Português (Brasil)' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
    await expect(page).toHaveTitle('Painel · Archwright');

    await page.reload();

    await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.getByRole('button', { name: 'EN, English' }).click();

    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  });

  test('o seletor funciona só com o teclado', async ({ page }) => {
    await mockApi(page, { locale: 'en' });
    await page.goto('/');

    await page.getByRole('button', { name: 'PT, Português (Brasil)' }).focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'PT, Português (Brasil)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  for (const path of [
    '/projetos/novo',
    '/historico',
    '/comecar',
    '/docs',
    '/docs/banner',
    '/sobre',
  ]) {
    test(`${path} não tem violações de acessibilidade em inglês`, async ({ page }) => {
      await mockApi(page, { locale: 'en' });
      await mockProjectApi(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  }

  test('o formulário e a prévia aparecem em inglês', async ({ page }) => {
    await mockApi(page, { locale: 'en' });
    await mockProjectApi(page);
    await page.goto('/projetos/novo');

    await expect(page.getByRole('heading', { name: 'New project', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: /Generate project/ }).first()).toBeVisible();
    await expect(page.getByText('Ver as')).toHaveCount(0);
  });

  test('em inglês o formulário não mostra "(opcional)" em nenhum estilo', async ({ page }) => {
    await mockApi(page, { locale: 'en' });
    await mockProjectApi(page);
    await page.goto('/projetos/novo');
    await page.getByRole('button', { name: 'Full view' }).click();

    for (const style of [/Modular hexagonal/, /Layered hexagonal/]) {
      await page.getByRole('radio', { name: style }).check();

      await expect(page.getByText('(optional)').first()).toBeVisible();
      await expect(page.getByText('(opcional)')).toHaveCount(0);
    }
  });
});
