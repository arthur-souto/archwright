import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiStatus } from '@core/http/api-status.service';
import { ThemeService } from '@core/theme/theme.service';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { IconName } from '@shared/ui/icon/icons.generated';
import { LayoutService } from './layout.service';

const LABELS = {
  checking: 'Verificando a API...',
  starting: 'Preparando o gerador...',
  online: 'API conectada',
  offline: 'API indisponível',
} as const;

const ICONS: Record<keyof typeof LABELS, IconName> = {
  checking: 'info',
  starting: 'warning',
  online: 'checkmark-circle',
  offline: 'error-circle',
};

@Component({
  selector: 'aw-topbar',
  imports: [ButtonComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css',
})
export class TopbarComponent {
  protected readonly layout = inject(LayoutService);
  protected readonly theme = inject(ThemeService);
  private readonly status = inject(ApiStatus);

  protected readonly apiLabel = computed(() => LABELS[this.status.state()]);
  protected readonly apiState = computed(() => this.status.state());
  protected readonly apiIcon = computed(() => ICONS[this.status.state()]);
  protected readonly themeLabel = computed(() =>
    this.theme.theme() === 'dark' ? 'Usar o tema claro' : 'Usar o tema escuro',
  );
}
