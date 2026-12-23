import { type Page, expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations, mockApi, setTheme } from './support';

const SLUGS = [
  'visao-geral',
  'estilos-de-arquitetura',
  'fitness-functions',
  'dependencias',
  'logs-json',
  'banner',
  'api',
  'perguntas-frequentes',
];

const START_PAGES = ['/', '/docs', '/comecar', '/sobre', '/historico', '/projetos/novo'];

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

async function linksOn(page: Page): Promise<{ internal: string[]; external: string[] }> {
  const hrefs = await page
    .locator('a[href]')
    .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href') ?? ''));
  const internal = hrefs.filter((href) => href.startsWith('/') && !href.startsWith('//'));
  const external = hrefs.filter((href) => /^https?:/.test(href));

  return { internal: [...new Set(internal)], external: [...new Set(external)] };
}

async function expectPageIsReal(
  page: Page,
  href: string,
): Promise<{ internal: string[]; external: string[] }> {
  const [path = '', fragment] = href.split('#');
  await page.goto(path);
  await expect(page.locator('main, #conteudo').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Página não encontrada' }), href).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 }).first(), href).toBeVisible();

  if (fragment) {
    await expect(page.locator(`[id="${fragment}"]`), href).toHaveCount(1);
  }

  return linksOn(page);
}

test.describe('Links e páginas', () => {
  test('todo link interno do Painel, do menu e das páginas de conteúdo abre uma página pronta', async ({
    page,
  }) => {
    const visited = new Set<string>();
    const queue = [...START_PAGES];
    const external = new Set<string>();

    while (queue.length > 0) {
      const next = queue.shift() ?? '';
      if (visited.has(next)) {
        continue;
      }

      visited.add(next);
      const found = await expectPageIsReal(page, next);
      found.external.forEach((href) => external.add(href));

      for (const href of found.internal) {
        if (!visited.has(href)) {
          queue.push(href);
        }
      }
    }

    for (const slug of SLUGS) {
      expect(visited.has(`/docs/${slug}`), slug).toBe(true);
    }

    expect(visited.size).toBeGreaterThan(20);
    expect(external.size).toBeGreaterThan(3);
  });

  test('links externos abrem em nova aba, sem repassar o contexto da página', async ({ page }) => {
    for (const path of ['/sobre', '/docs/visao-geral', '/docs/api']) {
      await page.goto(path);
      const unsafe = await page
        .locator('a[href^="http"]')
        .evaluateAll((anchors) =>
          anchors
            .filter(
              (anchor) =>
                anchor.getAttribute('target') !== '_blank' ||
                !(anchor.getAttribute('rel') ?? '').includes('noopener'),
            )
            .map((anchor) => anchor.getAttribute('href')),
        );

      expect(unsafe, path).toEqual([]);
    }
  });

  test('uma página da documentação que não existe mostra o estado vazio, não um erro', async ({
    page,
  }) => {
    await page.goto('/docs/nao-existe');

    await expect(
      page.getByRole('heading', { name: 'Página não encontrada', level: 1 }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Ir para a documentação' }).click();
    await expect(page).toHaveURL(/\/docs$/);
  });
});

test.describe('Documentação', () => {
  test('o índice lista as páginas e o título do navegador acompanha a página', async ({ page }) => {
    await page.goto('/docs');

    for (const slug of SLUGS) {
      await expect(page.locator(`a[href="/docs/${slug}"]`).first()).toBeVisible();
    }

    await page.locator('a[href="/docs/banner"]').first().click();
    await expect(page).toHaveTitle('Banner · Archwright');
    await expect(page.getByRole('heading', { name: 'Banner', level: 1 })).toBeVisible();
  });

  test('a busca acha o trecho certo e leva à seção', async ({ page }) => {
    await page.goto('/docs');

    await page.getByLabel('Buscar na documentação').fill('banner-mode');

    await expect(page.getByRole('status').filter({ hasText: /resultado/ })).toBeVisible();
    await page
      .getByRole('link', { name: /Banner.*Com logs JSON/ })
      .first()
      .click();

    await expect(page).toHaveURL(/\/docs\/banner#com-logs-json$/);
    await expect(page.getByRole('heading', { name: /Com logs JSON/ })).toBeInViewport();
  });

  test('busca sem resultado avisa, e Esc limpa o campo', async ({ page }) => {
    await page.goto('/docs');
    const field = page.getByLabel('Buscar na documentação');

    await field.fill('zzzinexistentezzz');
    await expect(page.getByText('Nenhum resultado.')).toBeVisible();

    await field.press('Escape');
    await expect(field).toHaveValue('');
  });

  test('o índice "Nesta página" leva à seção e a seção fica visível', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'o índice lateral não aparece no celular');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/docs/logs-json');

    await page
      .getByRole('navigation', { name: 'Nesta página' })
      .getByRole('link', { name: 'Perfil dev' })
      .click();

    await expect(page).toHaveURL(/#perfil-dev$/);
    await expect(page.getByRole('heading', { name: /Perfil dev/ })).toBeInViewport();
  });

  test('o botão Copiar põe o código na área de transferência', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'a leitura da área de transferência é só no Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/docs/visao-geral');

    await page.getByRole('button', { name: 'Copiar' }).first().click();

    await expect(page.getByText('Copiado').first()).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('./mvnw verify');
  });

  test('as tabelas rolam em telas estreitas sem estourar a página', async ({ page }) => {
    await page.goto('/docs/fitness-functions');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole('region', { name: 'Regras de arquitetura geradas' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'FF-LAY-01' })).toBeVisible();
  });

  test('no celular, o menu de páginas abre e leva a outra página', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'só no celular');
    await page.goto('/docs/visao-geral');

    await page.getByText('Páginas da documentação').first().click();
    await page.getByRole('link', { name: 'Banner' }).first().click();

    await expect(page).toHaveURL(/\/docs\/banner$/);
  });

  test('o link de seção copia a âncora na URL', async ({ page }) => {
    await page.goto('/docs/banner');

    await page.getByRole('link', { name: 'Link para a seção Regras do texto' }).click();

    await expect(page).toHaveURL(/\/docs\/banner#regras$/);
  });
});

test.describe('Acabamento do texto', () => {
  test('listas têm marcadores, e o código inline não ganha espaços sobrando', async ({ page }) => {
    await page.goto('/docs/logs-json');

    const bullet = await page
      .locator('aw-doc-blocks ul')
      .first()
      .evaluate((list) => getComputedStyle(list).listStyleType);
    expect(bullet).toBe('disc');

    const paragraph = page.locator('aw-doc-blocks p').filter({ hasText: 'Com `logs-json`' });
    const text = await page
      .locator('aw-doc-blocks p', { hasText: 'o projeto recebe a classe' })
      .first()
      .innerText();
    expect(text).toContain('Com logs-json, o projeto recebe a classe JsonLog, que registra');
    await expect(paragraph).toHaveCount(0);
  });

  test('o conteúdo não encosta no cabeçalho da página', async ({ page }) => {
    for (const path of ['/docs/visao-geral', '/comecar']) {
      await page.goto(path);
      const header = await page.getByRole('heading', { level: 1 }).first().boundingBox();
      const description = page.locator('aw-page-header p').first();
      const descriptionBox = await description.boundingBox();
      const firstBlock = await page
        .locator('main aw-doc-blocks > :first-child, main .steps > li:first-child')
        .first()
        .boundingBox();

      expect(header && descriptionBox && firstBlock, path).toBeTruthy();
      expect(
        (firstBlock?.y ?? 0) - ((descriptionBox?.y ?? 0) + (descriptionBox?.height ?? 0)),
        path,
      ).toBeGreaterThanOrEqual(16);
    }
  });

  test('o número do passo não encosta no título', async ({ page }) => {
    await page.goto('/comecar');
    const badge = await page
      .locator('.steps > li')
      .first()
      .evaluate((item) => {
        const before = getComputedStyle(item, '::before');
        const heading = item.querySelector('h2')?.getBoundingClientRect();
        const left =
          item.getBoundingClientRect().left + parseFloat(before.left) + parseFloat(before.width);

        return (heading?.left ?? 0) - left;
      });

    expect(badge).toBeGreaterThanOrEqual(12);
  });
});

test.describe('Começar e Sobre', () => {
  test('Começar traz os passos, e o código de cada um pode ser copiado', async ({ page }) => {
    await page.goto('/comecar');

    await expect(page.getByRole('heading', { name: 'Compile e rode os testes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copiar' })).toHaveCount(5);
    await expect(page.getByRole('link', { name: 'Criar um projeto' })).toHaveAttribute(
      'href',
      '/projetos/novo',
    );
  });

  test('Sobre mostra a licença, o aviso de marca e o link do código', async ({ page }) => {
    await page.goto('/sobre');

    await expect(page.getByRole('link', { name: /Apache 2\.0/ })).toHaveAttribute(
      'href',
      /LICENSE$/,
    );
    await expect(
      page.getByText(
        'Spring e Spring Boot são marcas registradas da Broadcom Inc. O Archwright é um projeto independente, sem vínculo com o projeto Spring.',
      ),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Código-fonte no GitHub/ })).toBeVisible();
  });
});

test.describe('Acessibilidade das páginas de conteúdo', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const path of ['/docs', ...SLUGS.map((slug) => `/docs/${slug}`), '/comecar', '/sobre']) {
      test(`${path} sem violações no tema ${theme}`, async ({ page }) => {
        await setTheme(page, theme);
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

        await expectNoAccessibilityViolations(page);
      });
    }
  }
});
