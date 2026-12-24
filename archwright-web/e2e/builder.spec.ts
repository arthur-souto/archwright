import { type Page, expect, test } from '@playwright/test';
import { VALIDATION_BODY, historyEntry } from './fixtures';
import {
  advanceClockUntil,
  expectNoAccessibilityViolations,
  fillRequired,
  mockApi,
  mockProjectApi,
  setTheme,
  showForm,
  showFullView,
  showPreview,
} from './support';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

async function openBuilder(page: Page, byStep = false): Promise<void> {
  await page.goto('/projetos/novo');
  await expect(page.getByRole('heading', { name: 'Novo projeto', level: 1 })).toBeVisible();

  if (!byStep) {
    await showFullView(page);
  }
}

test.describe('Gerar projeto', () => {
  test('preenche, vê a prévia, baixa o ZIP e aparece no histórico', async ({ page, isMobile }) => {
    const api = await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);

    await showPreview(page);
    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
    await expect(page.getByText('Exemplo com nomes provisórios')).toHaveCount(0);
    await showForm(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    expect((await download).suggestedFilename()).toBe('pedido-api.zip');
    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Próximos passos' })).toBeVisible();
    expect(api.generateBodies).toHaveLength(1);
    expect(api.generateBodies[0]).toMatchObject({
      artifactId: 'pedido-api',
      groupId: 'com.acme',
      modules: ['pedidos'],
      bannerText: '',
      architectureStyle: 'HEXAGONAL_MODULAR',
    });

    if (isMobile) {
      await page.getByRole('button', { name: 'Alternar o menu de navegação' }).click();
    }

    await page.getByRole('link', { name: 'Histórico' }).click();
    await expect(page.getByRole('heading', { name: 'pedido-api', level: 2 })).toBeVisible();
  });

  test('o banner vazio por padrão e o texto digitado vai no pedido', async ({ page }) => {
    const api = await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await page.getByLabel('Texto do banner').fill('arthur-souto');
    await expect.poll(() => api.previewBodies.at(-1)).toMatchObject({ bannerText: 'arthur-souto' });

    await showPreview(page);
    await page.getByRole('tab', { name: 'Banner' }).click();
    await expect(page.locator('[role="tabpanel"][id^="preview-panel-"]')).toContainText(
      'pedido-api :: Spring Boot 4.2.1',
    );
  });

  test('o clique duplo gera um ZIP só', async ({ page }) => {
    const api = await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);

    const button = page.getByRole('button', { name: 'Gerar projeto' });
    await button.dblclick();
    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();

    expect(api.generateBodies).toHaveLength(1);
  });

  test('com teclado: preenche, escolhe o estilo com as setas e envia com Enter', async ({
    page,
  }) => {
    const api = await mockProjectApi(page);
    await openBuilder(page);

    await page.getByLabel('Artifact').focus();
    await page.keyboard.type('pedido-api');
    await page.keyboard.press('Tab');
    await page.keyboard.type('com.acme');
    await page.getByRole('radio', { name: /Hexagonal em camadas/ }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('radio', { name: /Hexagonal em camadas/ })).toBeChecked();

    await page.getByLabel('Artifact').focus();
    await page.keyboard.press('Enter');

    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();
    expect(api.generateBodies[0]).toMatchObject({ architectureStyle: 'HEXAGONAL_LAYERED' });
  });
});

test.describe('Barra de geração', () => {
  test('no computador, a prévia fica embaixo do formulário, em largura total, e o botão fica fixo', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'só no computador');
    await mockProjectApi(page);
    await openBuilder(page);
    const button = page.getByRole('button', { name: 'Gerar projeto' });

    await expect(button).toBeInViewport();
    await page.getByLabel('Texto do banner').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 3000);
    await expect(button).toBeInViewport();

    const form = await page.locator('#project-form').boundingBox();
    const preview = await page
      .getByRole('complementary', { name: 'Prévia do projeto' })
      .boundingBox();
    expect(form && preview && preview.y >= form.y + form.height - 1).toBe(true);
    expect((preview?.width ?? 0) >= (form?.width ?? 1) - 1).toBe(true);
  });

  test('em tablet e notebook pequeno (de 48 a 80 rem), a barra também fica fixa embaixo', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'só no computador');
    await page.setViewportSize({ width: 1024, height: 700 });
    await mockProjectApi(page);
    await openBuilder(page);
    const button = page.getByRole('button', { name: 'Gerar projeto' });

    await expect(button).toBeInViewport();
    await page.mouse.wheel(0, 2500);
    await expect(button).toBeInViewport();
    await page.mouse.wheel(0, 20000);
    await expect(button).toBeInViewport();

    const bar = await page.locator('aw-generate-bar.floating').boundingBox();
    const menu = await page.locator('aw-sidenav').boundingBox();
    expect(bar && menu && bar.x >= menu.x + menu.width - 1).toBe(true);
  });

  test('no celular, a barra fica fixa embaixo nas duas abas e não cobre o campo focado', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'só no celular');
    await mockProjectApi(page);
    await openBuilder(page);
    const button = page.getByRole('button', { name: 'Gerar projeto' });

    await expect(button).toBeInViewport();
    await page.mouse.wheel(0, 6000);
    await expect(button).toBeInViewport();

    const last = page.getByRole('checkbox', { name: /Gerar fitness functions/ });
    await last.focus();
    const field = await last.boundingBox();
    const bar = await page.locator('aw-generate-bar.floating').boundingBox();
    expect(field && bar && field.y + field.height <= bar.y).toBe(true);

    await showPreview(page);
    await expect(button).toBeInViewport();
  });

  test('mostra o estado de geração e bloqueia o botão enquanto gera', async ({ page }) => {
    await mockProjectApi(page, { generateDelayMs: 1200 });
    await openBuilder(page);
    await fillRequired(page);

    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    await expect(page.getByText('Gerando o projeto...')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Gerando...' })).toBeDisabled();
    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Gerar projeto' })).toBeEnabled();
  });

  test('"Ir ao primeiro erro" leva o foco ao campo', async ({ page }) => {
    await mockProjectApi(page, { generateStatus: 400, generateBody: VALIDATION_BODY });
    await openBuilder(page);
    await page.getByRole('button', { name: 'Gerar projeto' }).click();
    await expect(page.getByLabel('Artifact')).toBeFocused();

    await page.getByLabel('Group').focus();
    await page.getByRole('button', { name: 'Ir ao primeiro erro' }).click();

    await expect(page.getByLabel('Artifact')).toBeFocused();
  });

  test('não tem mais a seção Gerar no fim do formulário', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);

    await expect(
      page.getByRole('main').getByRole('heading', { name: 'Gerar', exact: true }),
    ).toHaveCount(0);
  });
});

test.describe('API iniciando', () => {
  test('na prévia, 504 e 502 mostram "Preparando o gerador..." e depois entregam o resultado', async ({
    page,
  }) => {
    await page.clock.install();
    const api = await mockProjectApi(page, { previewStatuses: [504, 502, 200] });
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);
    await advanceClockUntil(page, () => page.getByText('Preparando o gerador...').isVisible());

    await expect(page.getByText('Preparando o gerador...')).toBeVisible();
    await expect(page.getByText('Não foi possível atualizar a prévia')).toHaveCount(0);

    await advanceClockUntil(page, () => page.getByText(/Prévia: \d+ arquivos/).isVisible());

    await expect(page.getByText(/Prévia: \d+ arquivos/)).toBeVisible();
    await expect(page.getByText('Preparando o gerador...')).toHaveCount(0);
    expect(api.previewCalls()).toBeGreaterThanOrEqual(3);
  });

  test('503 sem BUSY também é tratado como início, e não como erro', async ({ page }) => {
    await page.clock.install();
    await mockProjectApi(page, { previewStatuses: [5030, 5030, 5030, 200] });
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);
    await advanceClockUntil(page, () => page.getByText('Preparando o gerador...').isVisible());

    await expect(page.getByText('Preparando o gerador...')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await advanceClockUntil(page, () => page.getByText(/Prévia: \d+ arquivos/).isVisible());
    await expect(page.getByText(/Prévia: \d+ arquivos/)).toBeVisible();
  });

  test('ao gerar, a barra avisa que o gerador está preparando e baixa o ZIP quando ele responde', async ({
    page,
  }) => {
    await page.clock.install();
    const api = await mockProjectApi(page, { generateStatuses: [504, 200] });
    await openBuilder(page);
    await fillRequired(page);
    await page.clock.runFor(1000);
    const download = page.waitForEvent('download');

    await page.getByRole('button', { name: 'Gerar projeto' }).click();
    await page.clock.runFor(500);

    await expect(
      page.getByText(/Preparando o gerador\.\.\. isso leva cerca de 1 minuto/),
    ).toBeVisible();
    await expect(page.getByText('Não foi possível gerar.')).toHaveCount(0);

    await advanceClockUntil(page, () =>
      page.getByText('Projeto gerado', { exact: true }).isVisible(),
    );

    expect((await download).suggestedFilename()).toBe('pedido-api.zip');
    await expect(page.getByText('Projeto gerado', { exact: true })).toBeVisible();
    expect(api.generateCalls()).toBe(2);
  });

  test('depois de 2 minutos sem resposta, mostra o erro e permite tentar de novo', async ({
    page,
  }) => {
    await page.clock.install();
    await mockProjectApi(page, { generateStatus: 504 });
    await openBuilder(page);
    await fillRequired(page);
    await page.clock.runFor(1000);

    await page.getByRole('button', { name: 'Gerar projeto' }).click();
    await advanceClockUntil(page, () => page.getByText(/Preparando o gerador/).isVisible());
    await expect(page.getByText(/Preparando o gerador/)).toBeVisible();

    await advanceClockUntil(page, () => page.getByText('Não foi possível gerar.').isVisible());

    await expect(page.getByText('Não foi possível gerar.')).toBeVisible();
    await expect(page.getByText(/não ficou pronto em 2 minutos/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  });
});

test.describe('Textos do site', () => {
  test('a descrição da página fala da prévia conforme o layout', async ({ page, isMobile }) => {
    await mockProjectApi(page);
    await openBuilder(page);

    const description = isMobile ? /aba Prévia/ : /prévia abaixo/;
    await expect(page.getByText(description).first()).toBeVisible();
    await expect(page.getByText(isMobile ? /prévia abaixo/ : /aba Prévia/)).toHaveCount(0);
  });

  test('o exemplo do banner é neutro e a ajuda não cita o Maven Central', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);

    await expect(page.getByLabel('Texto do banner')).toHaveAttribute(
      'placeholder',
      'Ex.: minha-api',
    );
    await expect(page.getByText('Maven Central')).toHaveCount(0);
    await expect(page.getByText('arthur-souto')).toHaveCount(0);
  });
});

test.describe('Abas da prévia', () => {
  const NAMES = ['Estrutura', 'Arquivos', 'Dependências', 'Regras', 'Avisos', 'Banner'];

  test('as seis abas existem e cada uma é alcançável e fica visível ao ser escolhida', async ({
    page,
  }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);
    const list = page.locator('[id^="preview-panel"], aw-preview-panel').first();
    await expect(list).toBeVisible();

    for (const name of NAMES) {
      const tab = page.getByRole('tab', { name: new RegExp(`^${name}`) });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(tab).toBeInViewport({ ratio: 0.99 });

      const inside = await tab.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const bounds = el.parentElement?.getBoundingClientRect();

        return bounds !== undefined && box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
      });
      expect(inside).toBe(true);
    }
  });

  test('pelo teclado, End chega ao Banner e Home volta à Estrutura', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);

    await page.getByRole('tab', { name: /^Estrutura/ }).focus();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: /^Banner/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('tab', { name: /^Banner/ })).toBeInViewport({ ratio: 0.99 });

    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: /^Estrutura/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('Avisos ganha destaque quando há avisos e a contagem acompanha a prévia', async ({
    page,
  }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);

    const badge = page.getByRole('tab', { name: /^Avisos/ }).locator('.count');
    await expect(badge).toHaveText('1');
    await expect(badge).toHaveClass(/attention/);
    await expect(page.getByRole('tab', { name: /^Arquivos/ }).locator('.count')).not.toHaveClass(
      /attention/,
    );
    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Regras no formulário', () => {
  test('recolhidas por padrão, com o total real, e abrem com o teclado', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    const summary = page.locator('details.rules > summary');
    const total = Number(/\d+/.exec(((await summary.textContent()) ?? '').trim())?.[0]);

    expect(total).toBeGreaterThan(10);
    await expect(page.getByText('FF-LAY-01')).toBeHidden();

    const details = page.locator('details.rules');

    await expect(async () => {
      if (!(await details.evaluate((element: HTMLDetailsElement) => element.open))) {
        await summary.focus();
        await page.keyboard.press('Enter');
      }

      expect(await details.evaluate((element: HTMLDetailsElement) => element.open)).toBe(true);
    }).toPass();

    await expect(page.getByText('FF-LAY-01')).toBeVisible();
    await expect(page.locator('details.rules li')).toHaveCount(total);
    await expectNoAccessibilityViolations(page);
  });

  test('o total muda com as dependências e some com as fitness functions desligadas', async ({
    page,
  }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    const summary = page.locator('details.rules > summary');
    const before = ((await summary.textContent()) ?? '').trim();

    await page.getByRole('radio', { name: /Nenhuma/ }).check();
    await expect(summary).not.toHaveText(before);

    await page.getByRole('checkbox', { name: /Gerar fitness functions/ }).uncheck();
    await expect(summary).toHaveCount(0);
  });
});

test.describe('Erros', () => {
  test('VALIDATION_FAILED marca cada campo e leva o foco ao primeiro erro', async ({ page }) => {
    await mockProjectApi(page, { generateStatus: 400, generateBody: VALIDATION_BODY });
    await openBuilder(page);

    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    const artifact = page.getByLabel('Artifact');
    await expect(artifact).toBeFocused();
    await expect(artifact).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Group')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Use letras minúsculas, números, - ou .')).toBeVisible();
    await expect(page.getByText('Use segmentos em minúsculas separados por ponto')).toBeVisible();
    await expect(page.getByText('2 campos com erro')).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await artifact.fill('pedido-api');
    await expect(artifact).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('o foco só vai ao erro ao gerar, não enquanto digita', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);

    await page.getByLabel('Group').focus();
    await page.keyboard.type('X');

    await expect(page.getByLabel('Group')).toBeFocused();
  });

  test('erro do servidor ao gerar mostra mensagem e permite tentar de novo', async ({ page }) => {
    await mockProjectApi(page, { generateStatus: 500 });
    await openBuilder(page);
    await fillRequired(page);

    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    await expect(page.getByText('Não foi possível gerar.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
    await expect(page.getByLabel('Artifact')).toHaveValue('pedido-api');
  });

  test('503 no preview tenta de novo depois do Retry-After e acaba mostrando a prévia', async ({
    page,
  }) => {
    const api = await mockProjectApi(page, { previewStatuses: [503, 503] });
    await openBuilder(page);
    await showPreview(page);

    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible({ timeout: 10_000 });
    expect(api.previewCalls()).toBe(3);
  });

  test('preview com 500 mostra o erro e o botão de tentar de novo funciona', async ({ page }) => {
    const api = await mockProjectApi(page, { previewStatuses: [500] });
    await openBuilder(page);
    await showPreview(page);

    await expect(page.getByText('Não foi possível atualizar a prévia')).toBeVisible();
    await page.getByRole('button', { name: 'Tentar de novo' }).click();

    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
    expect(api.previewCalls()).toBe(2);
  });

  test('API lenta: o formulário continua usável e a prévia anterior fica visível', async ({
    page,
  }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await showPreview(page);
    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
    await showForm(page);

    await page.unroute('**/api/projects/preview');
    await mockProjectApi(page, { previewDelayMs: 1500 });
    await page.getByLabel('Artifact').fill('outro-nome');
    await page.getByLabel('Group').fill('com.acme');
    await expect(page.getByLabel('Group')).toHaveValue('com.acme');

    await showPreview(page);
    await expect(page.getByText('Atualizando a prévia...')).toBeVisible();
    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
    await expect(page.getByText('Atualizando a prévia...')).toBeHidden({ timeout: 8000 });
  });
});

test.describe('Prévia e opções', () => {
  test('mostra a estrutura, as regras e os avisos devolvidos pela API', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);

    await expect(page.getByText('com.acme.pedidoapi')).toBeVisible();
    await page.getByRole('tab', { name: /Avisos/ }).click();
    await expect(page.locator('[role="tabpanel"][id^="preview-panel-"]')).toContainText(
      'traceId e spanId só aparecem dentro de um span',
    );
    await page.getByRole('tab', { name: /Regras/ }).click();
    await expect(page.locator('[role="tabpanel"][id^="preview-panel-"]')).toContainText(
      'FF-LAY-01',
    );
  });

  test('as abas respondem às setas do teclado', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await showPreview(page);
    await page.getByRole('tab', { name: 'Estrutura' }).focus();

    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('tab', { name: /Arquivos/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('tab', { name: /Arquivos/ })).toBeFocused();
  });

  test('o kit Nenhum limpa as dependências e o docker-compose fica desativado', async ({
    page,
  }) => {
    await mockProjectApi(page);
    await openBuilder(page);

    await page.getByRole('checkbox', { name: /^Spring Web/ }).waitFor();
    await page.getByRole('radio', { name: /Nenhuma/ }).check();

    await expect(page.getByRole('checkbox', { name: /^Spring Web/ })).not.toBeChecked();
    await expect(page.getByRole('checkbox', { name: /docker-compose/ })).toBeDisabled();
  });

  test('um modelo do painel preenche o formulário', async ({ page }) => {
    await mockProjectApi(page);
    await page.goto('/projetos/novo?modelo=api-minimal');
    await showFullView(page);

    await expect(page.getByRole('radio', { name: /Hexagonal em camadas/ })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: /^Spring Web/ })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: /^JPA/ })).not.toBeChecked();
  });
});

test.describe('Acessibilidade', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`o formulário com a prévia não tem violações no tema ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      await mockProjectApi(page);
      await openBuilder(page);
      await fillRequired(page);
      await expectNoAccessibilityViolations(page);

      await showPreview(page);
      await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  }

  test('a prévia em cada aba não tem violações', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);
    await showPreview(page);
    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();

    for (const name of [/Arquivos/, /Dependências/, /Regras/, /Avisos/, 'Banner']) {
      await page.getByRole('tab', { name }).click();
      await expectNoAccessibilityViolations(page);
    }
  });

  test('o erro de rede na prévia não tem violações', async ({ page }) => {
    await mockProjectApi(page, { previewStatuses: [500] });
    await openBuilder(page);
    await showPreview(page);
    await expect(page.getByText('Não foi possível atualizar a prévia')).toBeVisible();

    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'só no celular');

  test('a prévia vira uma aba, ao lado da aba do formulário', async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page);
    await fillRequired(page);

    await expect(page.getByRole('tab', { name: 'Formulário' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('tab', { name: 'Estrutura' })).toHaveCount(0);

    await page.getByRole('tab', { name: 'Prévia' }).click();
    await expect(page.getByText(/Prévia: 7 arquivos/)).toBeVisible();
    await expect(page.getByLabel('Artifact')).toHaveCount(0);
    await expectNoAccessibilityViolations(page);
  });

  test('um erro ao gerar volta para o formulário e foca o campo', async ({ page }) => {
    await mockProjectApi(page, { generateStatus: 400, generateBody: VALIDATION_BODY });
    await openBuilder(page);

    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    await expect(page.getByLabel('Artifact')).toBeFocused();
  });
});

test.describe('Histórico', () => {
  const seed = [
    historyEntry('a', 'pedido-api', ['web', 'jpa']),
    historyEntry('b', 'estoque-service', ['web']),
  ];

  test.beforeEach(async ({ page }) => {
    await page.addInitScript((entries) => {
      if (window.localStorage.getItem('aw.history.v1') === null) {
        window.localStorage.setItem('aw.history.v1', JSON.stringify(entries));
      }
    }, seed);
  });

  test('busca, mostra a contagem e filtra por dependência', async ({ page }) => {
    await page.goto('/historico');
    await expect(page.getByRole('heading', { name: 'pedido-api', level: 2 })).toBeVisible();
    await expect(page.getByText(/\d+ de \d+ projetos?/)).toHaveText('2 de 2 projetos');

    await page.getByLabel('Buscar').fill('jpa');

    await expect(page.getByText(/\d+ de \d+ projetos?/)).toHaveText('1 de 2 projetos');
    await expect(page.getByRole('heading', { name: 'estoque-service' })).toHaveCount(0);

    await page.getByLabel('Buscar').fill('nada-disso');
    await expect(page.getByText('Nenhum projeto combina com essa busca.')).toBeVisible();
  });

  test('reutilizar abre o formulário com as escolhas do projeto', async ({ page }) => {
    await mockProjectApi(page);
    await page.goto('/historico');

    await page.getByRole('link', { name: 'Reutilizar as escolhas de estoque-service' }).click();

    await expect(page).toHaveURL(/reutilizar=b/);
    await expect(page.getByLabel('Artifact')).toHaveValue('estoque-service');
    await expect(page.getByRole('radio', { name: /Hexagonal em camadas/ })).toBeChecked();
  });

  test('remove um projeto e avisa com um toast', async ({ page }) => {
    await page.goto('/historico');

    await page.getByRole('button', { name: 'Remover pedido-api do histórico' }).click();

    await expect(page.getByRole('heading', { name: 'pedido-api' })).toHaveCount(0);
    await expect(page.getByText('pedido-api removido do histórico.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'estoque-service' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'pedido-api' })).toHaveCount(0);
  });

  test('limpar pede confirmação e Cancelar não apaga nada', async ({ page }) => {
    await page.goto('/historico');

    await page.getByRole('button', { name: 'Limpar histórico' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Apagar o histórico?' });
    await expect(dialog).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: 'pedido-api' })).toBeVisible();

    await page.getByRole('button', { name: 'Limpar histórico' }).click();
    await page.getByRole('button', { name: 'Apagar', exact: true }).click();

    await expect(page.getByText('Nenhum projeto gerado ainda')).toBeVisible();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`a lista não tem violações de acessibilidade no tema ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      await page.goto('/historico');
      await expect(page.getByRole('heading', { name: 'pedido-api' })).toBeVisible();

      await expectNoAccessibilityViolations(page);
    });
  }

  test('o histórico vazio não tem violações de acessibilidade', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('aw.history.v1', '[]');
    });
    await page.goto('/historico');
    await expect(page.getByText('Nenhum projeto gerado ainda')).toBeVisible();

    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Formulário por etapas', () => {
  test.beforeEach(async ({ page }) => {
    await mockProjectApi(page);
    await openBuilder(page, true);
  });

  test('abre por etapas, com a barra de progresso e só a primeira etapa à mostra', async ({
    page,
  }) => {
    const progress = page.getByRole('progressbar', { name: 'Progresso do formulário' });

    await expect(page.getByRole('button', { name: 'Por etapas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(progress).toHaveAttribute('aria-valuenow', '1');
    await expect(progress).toHaveAttribute('aria-valuetext', 'Etapa 1 de 4: Projeto');
    await expect(page.getByText('Etapa 1 de 4:')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Projeto', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Versões', level: 2 })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Voltar' })).toBeDisabled();
  });

  test('Próximo e Voltar andam pelas quatro etapas e a barra acompanha', async ({ page }) => {
    const progress = page.getByRole('progressbar', { name: 'Progresso do formulário' });

    for (const [index, title] of ['Versões', 'Dependências', 'Opções'].entries()) {
      await page.getByRole('button', { name: 'Próximo' }).click();
      await expect(progress).toHaveAttribute('aria-valuenow', String(index + 2));
      await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    }

    await expect(page.getByRole('button', { name: 'Próximo' })).toHaveCount(0);
    await expect(page.getByText('Última etapa.')).toBeVisible();
    await expect(page.locator('.progress-bar')).toHaveAttribute('style', /width: 100%/);

    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByRole('heading', { name: 'Dependências', level: 2 })).toBeVisible();
  });

  test('o número da etapa leva direto a ela e marca a atual com aria-current', async ({ page }) => {
    await page
      .getByRole('button', { name: /Dependências/ })
      .first()
      .click();
    await expect(page.getByRole('button', { name: /Dependências/ }).first()).toHaveAttribute(
      'aria-current',
      'step',
    );
    await expect(page.getByRole('heading', { name: 'Dependências', level: 2 })).toBeVisible();
  });

  test('Visualização completa mostra tudo, some com as etapas e lembra a escolha', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Visualização completa' }).click();

    await expect(page.getByRole('progressbar')).toHaveCount(0);
    for (const title of ['Projeto', 'Versões', 'Dependências', 'Opções']) {
      await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
    }

    await page.reload();
    await expect(page.getByRole('button', { name: 'Visualização completa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Por etapas' }).click();
    await page.reload();
    await expect(page.getByRole('progressbar')).toBeVisible();
  });

  test('gerar com erro volta à etapa do primeiro campo errado e marca a etapa', async ({
    page,
  }) => {
    await mockProjectApi(page, { generateStatus: 400, generateBody: VALIDATION_BODY });
    await page.getByRole('button', { name: 'Próximo' }).click();
    await page.getByRole('button', { name: 'Próximo' }).click();
    await page.getByRole('button', { name: 'Gerar projeto' }).click();

    await expect(page.getByRole('heading', { name: 'Projeto', level: 2 })).toBeVisible();
    await expect(page.getByLabel('Artifact')).toBeFocused();
    await expect(
      page.getByRole('button', { name: /Projeto.*com campos a corrigir/ }),
    ).toBeVisible();
  });

  test('sem violações do axe nas etapas e na visualização completa', async ({ page }) => {
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Próximo' }).click();
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Visualização completa' }).click();
    await expectNoAccessibilityViolations(page);
  });
});

test.describe('Selo da API no topo', () => {
  test('é só um ícone colorido, sem fundo, e o estado fica no nome acessível', async ({ page }) => {
    await mockProjectApi(page);
    await page.goto('/');
    const status = page.locator('aw-topbar .status');

    await expect(status).toContainText('API conectada');
    await expect(status.locator('aw-icon')).toBeVisible();
    const style = await status.evaluate((element) => {
      const computed = getComputedStyle(element);

      return {
        background: computed.backgroundColor,
        border: computed.borderTopWidth,
        color: computed.color,
      };
    });
    expect(style.background).toBe('rgba(0, 0, 0, 0)');
    expect(style.border).toBe('0px');
    expect(style.color).not.toBe('rgba(0, 0, 0, 0)');
    const textBox = await status.locator('.aw-sr-only').boundingBox();
    expect(textBox === null || textBox.width <= 1).toBe(true);
  });
});
