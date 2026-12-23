import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { PanelComponent } from '@shared/ui/panel/panel.component';

@Component({
  selector: 'aw-history-page',
  imports: [EmptyStateComponent, PageHeaderComponent, PanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './history.page.html',
})
export class HistoryPage {}
