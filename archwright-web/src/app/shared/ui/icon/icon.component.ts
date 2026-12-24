import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, type IconName } from './icons.generated';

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
}
