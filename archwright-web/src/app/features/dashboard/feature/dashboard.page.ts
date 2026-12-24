import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogText } from '@core/catalog/catalog-text.service';
import { PRESETS } from '@core/catalog/presets';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { BadgeComponent } from '@shared/ui/badge/badge.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { PanelComponent } from '@shared/ui/panel/panel.component';
import { DashboardStore } from '../data-access/dashboard.store';
import { DOC_SHORTCUTS } from '../domain/dashboard.model';
import { ApiStatusCardComponent } from '../ui/api-status-card.component';
import { DocShortcutsComponent } from '../ui/doc-shortcuts.component';
import { PresetCardComponent } from '../ui/preset-card.component';
import { RecentProjectsComponent } from '../ui/recent-projects.component';

@Component({
  selector: 'aw-dashboard-page',
  imports: [
    AlertComponent,
    ApiStatusCardComponent,
    BadgeComponent,
    ButtonComponent,
    DocShortcutsComponent,
    IconComponent,
    PageHeaderComponent,
    PanelComponent,
    PresetCardComponent,
    RecentProjectsComponent,
    RouterLink,
    TranslatePipe,
  ],
  providers: [DashboardStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.css',
})
export class DashboardPage {
  protected readonly store = inject(DashboardStore);
  protected readonly text = inject(CatalogText);
  private readonly i18n = inject(I18n);
  protected readonly presets = PRESETS;
  protected readonly shortcuts = DOC_SHORTCUTS;

  protected formatDate(iso: string): string {
    return this.i18n.isoDate(iso);
  }
}
