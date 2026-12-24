import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { type FillMode, type WizardStep, progressPercent } from '../domain/wizard-steps';

@Component({
  selector: 'aw-fill-mode-nav',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fill-mode-nav.component.html',
  styleUrl: './fill-mode-nav.component.css',
})
export class FillModeNavComponent {
  private readonly i18n = inject(I18n);

  readonly mode = input.required<FillMode>();
  readonly steps = input.required<readonly WizardStep[]>();
  readonly step = input.required<number>();
  readonly failed = input.required<ReadonlySet<number>>();
  readonly modeChange = output<FillMode>();
  readonly stepChange = output<number>();

  protected readonly currentLabel = computed(() => {
    const label = this.steps()[this.step()]?.label;

    return label === undefined ? '' : this.i18n.t(label);
  });
  protected readonly progress = computed(() => progressPercent(this.step(), this.steps().length));
}
