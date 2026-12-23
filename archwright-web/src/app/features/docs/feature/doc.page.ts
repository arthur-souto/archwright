import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { DOC_PAGES, findDocPage } from '../domain/docs-content';
import { DocBlocksComponent } from '../ui/doc-blocks.component';
import { DocsSearchComponent } from '../ui/docs-search.component';

@Component({
  selector: 'aw-doc-page',
  imports: [
    DocBlocksComponent,
    DocsSearchComponent,
    EmptyStateComponent,
    PageHeaderComponent,
    RouterLink,
    RouterLinkActive,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc.page.html',
  styleUrl: './doc.page.css',
})
export class DocPage {
  readonly pagina = input<string>();

  protected readonly pages = DOC_PAGES;
  protected readonly page = computed(() => findDocPage(this.pagina() ?? null));
  protected readonly headings = computed(() =>
    (this.page()?.blocks ?? []).flatMap((block) => (block.kind === 'heading' ? [block] : [])),
  );
  protected readonly neighbors = computed(() => {
    const index = DOC_PAGES.findIndex((candidate) => candidate.slug === this.pagina());

    return {
      previous: index > 0 ? (DOC_PAGES[index - 1] ?? null) : null,
      next: index >= 0 ? (DOC_PAGES[index + 1] ?? null) : null,
    };
  });
}
