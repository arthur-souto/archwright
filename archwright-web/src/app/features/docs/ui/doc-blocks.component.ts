import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '@core/catalog/catalog.service';
import { Clock } from '@core/time/clock';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { BadgeComponent } from '@shared/ui/badge/badge.component';
import { CodeBlockComponent } from '@shared/ui/code-block/code-block.component';
import type { DocBlock } from '../domain/doc.model';
import { bootRows, dependencyRows, ruleRows } from '../domain/doc-tables';
import { DocInlineComponent } from './doc-inline.component';

@Component({
  selector: 'aw-doc-blocks',
  imports: [AlertComponent, BadgeComponent, CodeBlockComponent, DocInlineComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-blocks.component.html',
  styleUrl: './doc-blocks.component.css',
})
export class DocBlocksComponent {
  private readonly catalog = inject(CatalogService).catalog;
  private readonly clock = inject(Clock);

  readonly blocks = input.required<readonly DocBlock[]>();

  protected readonly rules = computed(() => ruleRows(this.catalog));
  protected readonly dependencies = computed(() => dependencyRows(this.catalog));
  protected readonly bootLines = computed(() => bootRows(this.catalog, this.clock.todayIso()));
}
