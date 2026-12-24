import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { ApiState } from '@core/http/api-status.service';
import { BadgeComponent, type Tone } from '@shared/ui/badge/badge.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';

interface StatusView {
  readonly label: MessageKey;
  readonly tone: Tone;
  readonly text: MessageKey;
}

const VIEWS: Record<ApiState, StatusView> = {
  checking: {
    label: 'apiCard.checking.label',
    tone: 'neutral',
    text: 'apiCard.checking.text',
  },
  starting: {
    label: 'apiCard.starting.label',
    tone: 'warning',
    text: 'apiCard.starting.text',
  },
  online: {
    label: 'apiCard.online.label',
    tone: 'success',
    text: 'apiCard.online.text',
  },
  offline: {
    label: 'apiCard.offline.label',
    tone: 'danger',
    text: 'apiCard.offline.text',
  },
};

@Component({
  selector: 'aw-api-status-card',
  imports: [BadgeComponent, ButtonComponent, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-status-card.component.html',
  styleUrl: './api-status-card.component.css',
})
export class ApiStatusCardComponent {
  readonly state = input.required<ApiState>();
  readonly recheck = output();

  protected readonly view = computed(() => VIEWS[this.state()]);
  protected readonly busy = computed(
    () => this.state() === 'checking' || this.state() === 'starting',
  );
}
