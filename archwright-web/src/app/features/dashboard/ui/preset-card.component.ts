import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Preset } from '@core/catalog/presets';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { BadgeComponent } from '@shared/ui/badge/badge.component';
import { ButtonComponent } from '@shared/ui/button/button.component';

@Component({
  selector: 'aw-preset-card',
  imports: [BadgeComponent, ButtonComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preset-card.component.html',
  styleUrl: './preset-card.component.css',
})
export class PresetCardComponent {
  protected readonly i18n = inject(I18n);

  readonly preset = input.required<Preset>();
  readonly styleLabel = input.required<string>();

  protected readonly queryParams = computed(() => ({ modelo: this.preset().id }));
  protected readonly dependencyCount = computed(() => this.preset().dependencies.length);
}
