import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aw-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './panel.component.html',
  styleUrl: './panel.component.css',
})
export class PanelComponent {
  readonly heading = input<string>();
  readonly description = input<string>();
}
