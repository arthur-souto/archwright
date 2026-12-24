import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { GeneratedSummary } from '../data-access/project-builder.store';
import { formatBytes } from '../domain/failure-text';

export type GenerateBarState = 'idle' | 'generating' | 'errors' | 'failed' | 'done';

@Component({
  selector: 'aw-generate-bar',
  imports: [ButtonComponent, IconComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './generate-bar.component.html',
  styleUrl: './generate-bar.component.css',
  host: { '[class.floating]': 'floating()', '[class.aw-fixed-action-bar]': 'floating()' },
})
export class GenerateBarComponent {
  protected readonly i18n = inject(I18n);

  readonly formId = input.required<string>();
  readonly generating = input(false);
  readonly preparing = input(false);
  readonly errorCount = input(0);
  readonly failureText = input('');
  readonly generated = input<GeneratedSummary | null>(null);
  readonly floating = input(false);

  readonly retry = output();
  readonly goToError = output();

  protected readonly state = computed<GenerateBarState>(() => {
    if (this.generating()) {
      return 'generating';
    }

    if (this.failureText() !== '') {
      return 'failed';
    }

    if (this.errorCount() > 0) {
      return 'errors';
    }

    return this.generated() === null ? 'idle' : 'done';
  });

  protected readonly size = computed(() => formatBytes(this.generated()?.bytes ?? 0, this.i18n));
  protected readonly errorLabel = computed(() =>
    this.i18n.plural('generate.errors', this.errorCount()),
  );
}
