import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { docPages } from '../domain/docs-content';
import { DocsSearchComponent } from '../ui/docs-search.component';

@Component({
  selector: 'aw-docs-page',
  imports: [DocsSearchComponent, IconComponent, PageHeaderComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './docs.page.html',
  styleUrl: './docs.page.css',
})
export class DocsPage {
  private readonly i18n = inject(I18n);

  protected readonly pages = computed(() => docPages(this.i18n.locale()));
}
