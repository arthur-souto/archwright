import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, ICON_VIEW_BOXES, type IconName } from './icons.generated';

@Component({
  selector: 'aw-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.css',
  host: { '[class.aw-icon-sm]': "size() === 'sm'" },
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input<'sm' | 'md'>('md');

  protected readonly paths = computed(() => ICON_PATHS[this.name()]);
  protected readonly viewBox = computed(() => ICON_VIEW_BOXES[this.name()] ?? '0 0 20 20');
}
