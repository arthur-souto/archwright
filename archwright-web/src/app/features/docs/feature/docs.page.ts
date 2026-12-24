import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { DOC_PAGES } from '../domain/docs-content';
import { DocsSearchComponent } from '../ui/docs-search.component';

@Component({
  selector: 'aw-docs-page',
  imports: [DocsSearchComponent, IconComponent, PageHeaderComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './docs.page.html',
  styleUrl: './docs.page.css',
})
export class DocsPage {
  protected readonly pages = DOC_PAGES;
}
