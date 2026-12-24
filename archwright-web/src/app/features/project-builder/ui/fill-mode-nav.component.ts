import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { type FillMode, type WizardStep, progressPercent } from '../domain/wizard-steps';

@Component({
  selector: 'aw-fill-mode-nav',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fill-mode-nav.component.html',
  styleUrl: './fill-mode-nav.component.css',
})
export class FillModeNavComponent {
  readonly mode = input.required<FillMode>();
  readonly steps = input.required<readonly WizardStep[]>();
  readonly step = input.required<number>();
  readonly failed = input.required<ReadonlySet<number>>();
  readonly modeChange = output<FillMode>();
  readonly stepChange = output<number>();

  protected readonly currentLabel = computed(() => this.steps()[this.step()]?.label ?? '');
  protected readonly progress = computed(() => progressPercent(this.step(), this.steps().length));
}
