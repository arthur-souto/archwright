import { DOC_SHORTCUTS } from '@features/dashboard/domain/dashboard.model';
import type { DocBlock } from './doc.model';
import { DOC_PAGES, findDocPage } from './docs-content';
import { parseInline } from './inline';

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

function linksOf(page: (typeof DOC_PAGES)[number]): readonly string[] {
  return page.blocks
    .flatMap(textsOf)
    .flatMap((text) => parseInline(text))
    .flatMap((segment) => (segment.kind === 'link' && segment.href ? [segment.href] : []));
}

describe('conteúdo da documentação', () => {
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
      expect(findDocPage(shortcut.slug), shortcut.slug).not.toBeNull();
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
        const target = path.startsWith('/docs/') ? findDocPage(path.slice('/docs/'.length)) : null;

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

    expect(everything).not.toMatch(/Abrir pasta|Escolher pasta/);
    expect(everything).not.toMatch(/arthur-souto(?!\/)/);
  });

  it('findDocPage devolve null para um slug desconhecido ou ausente', () => {
    expect(findDocPage('nao-existe')).toBeNull();
    expect(findDocPage(null)).toBeNull();
  });
});
