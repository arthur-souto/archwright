import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogText } from '@core/catalog/catalog-text.service';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { HistoryEntry } from '@core/storage/history-entry.model';
import { ProjectHistory } from '@core/storage/project-history.service';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { BadgeComponent } from '@shared/ui/badge/badge.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ConfirmService } from '@shared/ui/confirm-dialog/confirm.service';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { FieldComponent } from '@shared/ui/field/field.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { PanelComponent } from '@shared/ui/panel/panel.component';
import { ToastService } from '@shared/ui/toast/toast.service';
import { filterHistory } from '../domain/history-filter';

@Component({
  selector: 'aw-history-page',
  imports: [
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    FieldComponent,
    IconComponent,
    PageHeaderComponent,
    PanelComponent,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './history.page.html',
  styleUrl: './history.page.css',
})
export class HistoryPage {
  private readonly history = inject(ProjectHistory);
  protected readonly text = inject(CatalogText);
  protected readonly i18n = inject(I18n);
  private readonly confirmation = inject(ConfirmService);
  private readonly toasts = inject(ToastService);

  protected readonly query = signal('');
  protected readonly unavailable = this.history.unavailable;
  protected readonly total = computed(() => this.history.entries().length);
  protected readonly visible = computed(() => filterHistory(this.history.entries(), this.query()));

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected remove(entry: HistoryEntry): void {
    this.history.remove(entry.id);
    this.toasts.show(this.i18n.t('history.removed', { name: entry.choices.artifactId }), 'info');
  }

  protected clear(): void {
    this.confirmation
      .confirm({
        title: this.i18n.t('history.confirm.title'),
        message: this.i18n.t('history.confirm.message'),
        confirmLabel: this.i18n.t('history.confirm.action'),
        danger: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.history.clear();
          this.toasts.show(this.i18n.t('history.cleared'), 'info');
        }
      });
  }
}
