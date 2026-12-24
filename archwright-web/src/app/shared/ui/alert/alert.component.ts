import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import type { IconName } from '../icon/icons.generated';
import type { Tone } from '../badge/badge.component';

const ICONS: Record<Tone, IconName> = {
  neutral: 'info',
  accent: 'info',
  info: 'info',
  success: 'checkmark-circle',
  warning: 'warning',
  danger: 'error-circle',
};

@Component({
  selector: 'aw-alert',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alert.component.html',
  styleUrl: './alert.component.css',
  host: {
    '[class]': "'aw-tone-' + tone()",
    '[attr.role]': "tone() === 'danger' ? 'alert' : 'status'",
  },
})
export class AlertComponent {
  readonly tone = input<Tone>('info');
  readonly heading = input<string>();

  protected readonly icon = computed(() => ICONS[this.tone()]);
}
