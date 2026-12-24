import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { docPages } from '../domain/docs-content';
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
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc.page.html',
  styleUrl: './doc.page.css',
})
export class DocPage {
  readonly pagina = input<string>();

  private readonly i18n = inject(I18n);

  protected readonly pages = computed(() => docPages(this.i18n.locale()));
  protected readonly page = computed(
    () => this.pages().find((candidate) => candidate.slug === this.pagina()) ?? null,
  );
  protected readonly headings = computed(() =>
    (this.page()?.blocks ?? []).flatMap((block) => (block.kind === 'heading' ? [block] : [])),
  );
  protected readonly neighbors = computed(() => {
    const pages = this.pages();
    const index = pages.findIndex((candidate) => candidate.slug === this.pagina());

    return {
      previous: index > 0 ? (pages[index - 1] ?? null) : null,
      next: index >= 0 ? (pages[index + 1] ?? null) : null,
    };
  });
}
