import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ShellComponent } from '@core/layout/shell.component';

@Component({
  selector: 'aw-root',
  imports: [ShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
})
export class AppComponent {}
