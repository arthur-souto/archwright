import { DOC_SHORTCUTS } from '@features/dashboard/domain/dashboard.model';
import type { DocBlock, DocPage } from './doc.model';
import { DICTIONARIES } from '@core/i18n/dictionary';
import { LOCALES, type Locale } from '@core/i18n/locale';
import { parseInline } from '@shared/ui/rich-text/rich-text';
import { docPages, findDocPage } from './docs-content';

function textsOf(block: DocBlock): readonly string[] {
  switch (block.kind) {
    case 'paragraph':
    case 'note':
      return [block.text];
    case 'list':
      return block.items;
    case 'table':
      return block.rows.flat();
    default:
      return [];
  }
}

function linksOf(page: DocPage): readonly string[] {
  return page.blocks
    .flatMap(textsOf)
    .flatMap((text) => parseInline(text))
    .flatMap((segment) => (segment.kind === 'link' && segment.href ? [segment.href] : []));
}

describe.each(LOCALES)('conteúdo da documentação (%s)', (locale: Locale) => {
  const DOC_PAGES = docPages(locale);

  it('cada página tem slug único, título, resumo e conteúdo', () => {
    const slugs = DOC_PAGES.map((page) => page.slug);

    expect(new Set(slugs).size).toBe(slugs.length);

    for (const page of DOC_PAGES) {
      expect(page.slug).toMatch(/^[a-z0-9-]+$/);
      expect(page.title.trim()).not.toBe('');
      expect(page.summary.trim()).not.toBe('');
      expect(page.blocks.length).toBeGreaterThan(2);
    }
  });

  it('os atalhos do Painel apontam para páginas que existem', () => {
    for (const shortcut of DOC_SHORTCUTS) {
      expect(findDocPage(shortcut.slug, locale), shortcut.slug).not.toBeNull();
    }
  });

  it('os ids de seção são únicos em cada página e seguros para âncora', () => {
    for (const page of DOC_PAGES) {
      const ids = page.blocks.flatMap((block) => (block.kind === 'heading' ? [block.id] : []));

      expect(new Set(ids).size, page.slug).toBe(ids.length);

      for (const id of ids) {
        expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
      }
    }
  });

  it('todo link interno aponta para uma rota e uma âncora que existem', () => {
    const ROUTES = ['/', '/projetos/novo', '/historico', '/comecar', '/docs', '/sobre'];

    for (const page of DOC_PAGES) {
      for (const href of linksOf(page)) {
        if (!href.startsWith('/')) {
          continue;
        }

        const [path = '', fragment] = href.split('#');
        const target = path.startsWith('/docs/')
          ? findDocPage(path.slice('/docs/'.length), locale)
          : null;

        if (path.startsWith('/docs/')) {
          expect(target, `${page.slug}: ${href}`).not.toBeNull();

          if (fragment !== undefined) {
            const ids = (target?.blocks ?? []).flatMap((block) =>
              block.kind === 'heading' ? [block.id] : [],
            );
            expect(ids, `${page.slug}: ${href}`).toContain(fragment);
          }
        } else {
          expect(ROUTES, `${page.slug}: ${href}`).toContain(path);
        }
      }
    }
  });

  it('links externos usam https', () => {
    for (const page of DOC_PAGES) {
      for (const href of linksOf(page)) {
        expect(href.startsWith('/') || href.startsWith('https://'), `${page.slug}: ${href}`).toBe(
          true,
        );
      }
    }
  });

  it('não cita recursos que o site não tem', () => {
    const everything = DOC_PAGES.flatMap((page) => page.blocks.flatMap(textsOf)).join(' ');

    expect(everything).not.toMatch(/Abrir pasta|Escolher pasta|Open folder|Choose folder/);
    expect(everything).not.toMatch(/arthur-souto(?!\/)/);
  });

  it('findDocPage devolve null para um slug desconhecido ou ausente', () => {
    expect(findDocPage('nao-existe', locale)).toBeNull();
    expect(findDocPage(null, locale)).toBeNull();
  });
});

describe('inglês e português têm o mesmo conteúdo de documentação', () => {
  const english = docPages('en');
  const portuguese = docPages('pt-BR');

  it('as mesmas páginas, na mesma ordem', () => {
    expect(english.map((page) => page.slug)).toEqual(portuguese.map((page) => page.slug));
  });

  it('a mesma sequência de blocos e os mesmos ids de seção em cada página', () => {
    for (const [index, page] of portuguese.entries()) {
      const other = english[index];
      const shape = (blocks: readonly DocBlock[]): readonly string[] =>
        blocks.map((block) => (block.kind === 'heading' ? `heading:${block.id}` : block.kind));

      expect(shape(other?.blocks ?? []), page.slug).toEqual(shape(page.blocks));
    }
  });

  it('as listas e as tabelas têm o mesmo tamanho', () => {
    for (const [index, page] of portuguese.entries()) {
      const other = english[index]?.blocks ?? [];

      for (const [position, block] of page.blocks.entries()) {
        const twin = other[position];

        if (block.kind === 'list' && twin?.kind === 'list') {
          expect(twin.items.length, `${page.slug} #${String(position)}`).toBe(block.items.length);
        }

        if (block.kind === 'table' && twin?.kind === 'table') {
          expect(twin.head.length, `${page.slug} #${String(position)}`).toBe(block.head.length);
          expect(twin.rows.length, `${page.slug} #${String(position)}`).toBe(block.rows.length);
        }
      }
    }
  });

  it('os links dos dois idiomas apontam para os mesmos destinos', () => {
    for (const [index, page] of portuguese.entries()) {
      expect([...linksOf(english[index] ?? page)].sort(), page.slug).toEqual(
        [...linksOf(page)].sort(),
      );
    }
  });

  it('títulos e resumos existem nos dois idiomas', () => {
    for (const slug of portuguese.map((page) => page.slug)) {
      for (const locale of LOCALES) {
        expect(
          DICTIONARIES[locale][`docs.title.${slug}` as keyof (typeof DICTIONARIES)['en']],
        ).toBeTruthy();
        expect(
          DICTIONARIES[locale][`docs.summary.${slug}` as keyof (typeof DICTIONARIES)['en']],
        ).toBeTruthy();
      }
    }
  });
});
