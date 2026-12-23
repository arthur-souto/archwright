import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

@Component({
  selector: 'aw-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.css',
  host: { '[class]': "'aw-tone-' + tone()" },
})
export class BadgeComponent {
  readonly tone = input<Tone>('neutral');
  readonly dot = input(false);
}
