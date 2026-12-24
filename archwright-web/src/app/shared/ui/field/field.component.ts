import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'aw-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './field.component.html',
  styleUrl: './field.component.css',
})
export class FieldComponent {
  readonly label = input.required<string>();
  readonly controlId = input.required<string>();
  readonly help = input('');
  readonly errors = input<readonly string[]>([]);
  readonly optional = input(false);

  protected readonly helpId = computed(() => `${this.controlId()}-help`);
  protected readonly errorId = computed(() => `${this.controlId()}-error`);
}
