import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';

export interface BreadcrumbItem {
  readonly label: string;
  readonly link?: string | undefined;
}

@Component({
  selector: 'aw-breadcrumb',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './breadcrumb.component.html',
  styleUrl: './breadcrumb.component.css',
})
export class BreadcrumbComponent {
  readonly items = input<readonly BreadcrumbItem[]>([]);
}
