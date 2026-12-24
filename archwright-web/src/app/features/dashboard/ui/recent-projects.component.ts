import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogText } from '@core/catalog/catalog-text.service';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { HistoryEntry } from '@core/storage/history-entry.model';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';

@Component({
  selector: 'aw-recent-projects',
  imports: [ButtonComponent, EmptyStateComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recent-projects.component.html',
  styleUrl: './recent-projects.component.css',
})
export class RecentProjectsComponent {
  protected readonly text = inject(CatalogText);
  protected readonly i18n = inject(I18n);

  readonly entries = input.required<readonly HistoryEntry[]>();
}
