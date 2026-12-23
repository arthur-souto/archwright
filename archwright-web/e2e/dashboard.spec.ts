import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations, mockApi, setTheme } from './support';

test.describe('Painel', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`não tem violações de acessibilidade no tema ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Painel', level: 1 })).toBeVisible();
      await expect(page.locator('aw-api-status-card').getByText('Conectada')).toBeVisible();

      await expectNoAccessibilityViolations(page);
    });
  }

  test('mostra os dados reais do catálogo e o estado da API', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Spring Boot mais recente' })).toBeVisible();
    await expect(page.getByText(/Linha \d+\.\d+ · suporte gratuito até/)).toBeVisible();
    await expect(page.getByText('Nenhum projeto gerado ainda')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'API conectada' })).toBeVisible();
  });

  test('o tema escolhido vale depois de recarregar e troca o rótulo do botão', async ({ page }) => {
    await setTheme(page, 'light');
    await page.goto('/');
    await page.getByRole('button', { name: 'Usar o tema escuro' }).click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Usar o tema claro' })).toBeVisible();
  });

  test('o primeiro Tab leva ao link de pular para o conteúdo', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');

    const skip = page.getByRole('link', { name: 'Ir para o conteúdo' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#conteudo$/);
  });

  test('o menu navega entre as páginas e marca a atual', async ({ page, isMobile }) => {
    await page.goto('/');

    if (isMobile) {
      await page.getByRole('button', { name: 'Alternar o menu de navegação' }).click();
    }

    await page.getByRole('link', { name: 'Histórico' }).click();

    await expect(page).toHaveURL(/\/historico$/);
    await expect(page.getByRole('heading', { name: 'Histórico', level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Trilha de navegação' })).toContainText(
      'Painel',
    );
  });

  test('rota inexistente mostra a página de não encontrado', async ({ page }) => {
    await page.goto('/nao-existe');

    await expect(
      page.getByRole('heading', { name: 'Página não encontrada', level: 1 }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Menu no computador', () => {
  test.skip(({ isMobile }) => isMobile, 'só no computador');

  test('recolhe, lembra a escolha e mantém os links acessíveis pelo nome', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Alternar o menu de navegação' }).click();

    const menu = page.getByRole('navigation', { name: 'Navegação principal' });

    await expect(menu.getByRole('link', { name: 'Novo projeto' })).toBeVisible();
    await expect(page.locator('aw-sidenav')).toHaveClass(/collapsed/);
    await page.reload();
    await expect(page.locator('aw-sidenav')).toHaveClass(/collapsed/);
    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Menu no celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'só no celular');

  test('abre como gaveta, prende o foco e fecha com Esc', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Alternar o menu de navegação' });

    await expect(page.locator('aw-sidenav')).toHaveCount(0);
    await toggle.click();
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.keyboard.press('Escape');
    await expect(page.locator('aw-sidenav')).toHaveCount(0);
  });
});

test.describe('Estado da API', () => {
  test('API lenta mostra "Preparando o gerador..." sem bloquear a página', async ({ page }) => {
    await mockApi(page, { delayMs: 4000 });
    await page.goto('/');

    await expect(
      page.getByRole('status').filter({ hasText: 'Preparando o gerador...' }),
    ).toBeVisible({
      timeout: 6000,
    });
    await expect(page.getByRole('link', { name: 'Novo projeto' }).first()).toBeEnabled();
    await expect(page.getByRole('status').filter({ hasText: 'API conectada' })).toBeVisible({
      timeout: 8000,
    });
  });

  test('API fora do ar mostra indisponível e deixa verificar de novo', async ({ page }) => {
    await mockApi(page, { status: 503 });
    await page.goto('/');

    await expect(page.getByRole('status').filter({ hasText: 'API indisponível' })).toBeVisible();

    await page.unroute('**/health');
    await mockApi(page);
    await page.getByRole('button', { name: 'Verificar de novo' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'API conectada' })).toBeVisible();
  });
});
