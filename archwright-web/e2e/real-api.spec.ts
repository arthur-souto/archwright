import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { fillRequired, setLocale, showForm, showPreview } from './support';

test.skip(
  process.env['REAL_API'] === undefined,
  'Geração real: exige a archwright-api local; rode com REAL_API=1.',
);
test.skip(({ isMobile }) => isMobile, 'O fluxo é o mesmo; roda só no computador.');

test('gera um projeto de verdade pela interface e o ZIP bate com a prévia', async ({ page }) => {
  await setLocale(page, 'pt-BR');
  await page.goto('/projetos/novo');
  await fillRequired(page);
  await page.getByLabel('Texto do banner').fill('arthur-souto');

  await showPreview(page);
  const totals = page.getByText(/Prévia: \d+ arquivos/);
  await expect(totals).toBeVisible();
  await expect(page.getByText('Exemplo com nomes provisórios')).toHaveCount(0);
  const previewFiles = Number(
    /Prévia: (\d+) arquivos/.exec((await totals.textContent()) ?? '')?.[1],
  );
  expect(previewFiles).toBeGreaterThan(20);

  await page.getByRole('tab', { name: 'Banner' }).click();
  await expect(page.locator('[role="tabpanel"][id^="preview-panel-"]')).toContainText(
    'pedido-api :: Spring Boot',
  );
  await showForm(page);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Gerar projeto' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('pedido-api.zip');

  const zipPath = join(mkdtempSync(join(tmpdir(), 'aw-real-')), 'pedido-api.zip');
  await file.saveAs(zipPath);

  const entries = execFileSync('zipinfo', ['-1', zipPath], { encoding: 'utf8' })
    .split('\n')
    .filter((entry) => entry !== '' && !entry.endsWith('/'));
  expect(entries).toHaveLength(previewFiles);
  expect(entries).toContain('pedido-api/pom.xml');
  expect(entries).toContain('pedido-api/src/main/resources/banner.txt');

  const listing = execFileSync('zipinfo', [zipPath], { encoding: 'utf8' });
  expect(listing).toMatch(/[-?]rwxr-xr-x.*pedido-api\/mvnw\n/);

  await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();
  test.info().annotations.push({ type: 'zip', description: zipPath });
});

test('erros reais da API aparecem nos campos certos', async ({ page }) => {
  await setLocale(page, 'pt-BR');
  await page.goto('/projetos/novo');
  await page.getByLabel('Artifact').fill('Pedido API');
  await page.getByLabel('Group').fill('com.acme');
  await page.getByLabel('Módulos').fill('pedidos');
  await page.getByLabel('Texto do banner').fill('texto com acento é');

  await page.getByRole('button', { name: 'Gerar projeto' }).click();

  await expect(page.getByLabel('Artifact')).toBeFocused();
  await expect(page.getByLabel('Artifact')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Texto do banner')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Use até 20 caracteres: letras sem acento')).toBeVisible();
  await expect(page.getByLabel('Group')).not.toHaveAttribute('aria-invalid', 'true');
});
