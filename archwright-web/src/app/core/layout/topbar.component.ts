import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ApiStatus } from '@core/http/api-status.service';
import { ThemeService } from '@core/theme/theme.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { IconName } from '@shared/ui/icon/icons.generated';
import { LanguageSwitchComponent } from './language-switch.component';
import { LayoutService } from './layout.service';

const LABELS = {
  checking: 'api.checking',
  starting: 'api.starting',
  online: 'api.online',
  offline: 'api.offline',
} as const satisfies Record<string, MessageKey>;

const ICONS: Record<keyof typeof LABELS, IconName> = {
  checking: 'info',
  starting: 'warning',
  online: 'checkmark-circle',
  offline: 'error-circle',
};

@Component({
  selector: 'aw-topbar',
  imports: [ButtonComponent, IconComponent, LanguageSwitchComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css',
})
export class TopbarComponent {
  protected readonly layout = inject(LayoutService);
  protected readonly theme = inject(ThemeService);
  private readonly status = inject(ApiStatus);
  private readonly i18n = inject(I18n);

  protected readonly apiLabel = computed(() => this.i18n.t(LABELS[this.status.state()]));
  protected readonly apiState = computed(() => this.status.state());
  protected readonly apiIcon = computed(() => ICONS[this.status.state()]);
  protected readonly themeLabel = computed(() =>
    this.i18n.t(this.theme.theme() === 'dark' ? 'shell.themeToLight' : 'shell.themeToDark'),
  );
}
