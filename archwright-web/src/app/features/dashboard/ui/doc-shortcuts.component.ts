import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DocShortcut } from '../domain/dashboard.model';

@Component({
  selector: 'aw-doc-shortcuts',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-shortcuts.component.html',
  styleUrl: './doc-shortcuts.component.css',
})
export class DocShortcutsComponent {
  readonly shortcuts = input.required<readonly DocShortcut[]>();
}
