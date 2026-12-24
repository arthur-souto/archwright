import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger';
export type ButtonSize = 'md' | 'lg';

@Component({
  selector: 'button[awButton], a[awButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './button.component.html',
  styleUrl: './button.component.css',
  host: {
    class: 'aw-button',
    '[class.aw-button-primary]': "variant() === 'primary'",
    '[class.aw-button-secondary]': "variant() === 'secondary'",
    '[class.aw-button-subtle]': "variant() === 'subtle'",
    '[class.aw-button-danger]': "variant() === 'danger'",
    '[class.aw-button-lg]': "size() === 'lg'",
    '[class.aw-button-icon]': 'iconOnly()',
  },
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly iconOnly = input(false);
}
