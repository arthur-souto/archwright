import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArchitectureStyle } from '@core/catalog/catalog.model';
import type { HistoryEntry } from '@core/storage/history-entry.model';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { styleLabel } from '../domain/dashboard.model';

@Component({
  selector: 'aw-recent-projects',
  imports: [ButtonComponent, DatePipe, EmptyStateComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recent-projects.component.html',
  styleUrl: './recent-projects.component.css',
})
export class RecentProjectsComponent {
  readonly entries = input.required<readonly HistoryEntry[]>();
  readonly styles = input.required<readonly ArchitectureStyle[]>();

  protected label(id: string): string {
    return styleLabel(this.styles(), id);
  }
}
