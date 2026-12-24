import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';

const FEEDBACK_MS = 2000;

@Component({
  selector: 'aw-code-block',
  imports: [ButtonComponent, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './code-block.component.html',
  styleUrl: './code-block.component.css',
})
export class CodeBlockComponent {
  private readonly clipboard = inject(Clipboard);

  readonly code = input.required<string>();
  readonly label = input.required<string>();
  readonly copyable = input(true);

  protected readonly copied = signal(false);

  protected copy(): void {
    if (this.clipboard.copy(this.code())) {
      this.copied.set(true);
      setTimeout(() => {
        this.copied.set(false);
      }, FEEDBACK_MS);
    }
  }
}
