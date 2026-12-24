import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { DocShortcut } from '../domain/dashboard.model';

@Component({
  selector: 'aw-doc-shortcuts',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-shortcuts.component.html',
  styleUrl: './doc-shortcuts.component.css',
})
export class DocShortcutsComponent {
  readonly shortcuts = input.required<readonly DocShortcut[]>();
}
