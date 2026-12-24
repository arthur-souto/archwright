import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogText } from '@core/catalog/catalog-text.service';
import { CatalogService } from '@core/catalog/catalog.service';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { Clock } from '@core/time/clock';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { BadgeComponent } from '@shared/ui/badge/badge.component';
import { CodeBlockComponent } from '@shared/ui/code-block/code-block.component';
import { RichTextComponent } from '@shared/ui/rich-text/rich-text.component';
import type { DocBlock } from '../domain/doc.model';
import { bootRows, dependencyRows, ruleRows } from '../domain/doc-tables';

@Component({
  selector: 'aw-doc-blocks',
  imports: [
    AlertComponent,
    BadgeComponent,
    CodeBlockComponent,
    RichTextComponent,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-blocks.component.html',
  styleUrl: './doc-blocks.component.css',
})
export class DocBlocksComponent {
  private readonly catalog = inject(CatalogService).catalog;
  private readonly clock = inject(Clock);
  private readonly i18n = inject(I18n);
  private readonly text = inject(CatalogText);

  readonly blocks = input.required<readonly DocBlock[]>();

  protected readonly rules = computed(() => ruleRows(this.catalog, this.i18n, this.text));
  protected readonly dependencies = computed(() => dependencyRows(this.catalog, this.text));
  protected readonly bootLines = computed(() =>
    bootRows(this.catalog, this.i18n, this.clock.todayIso()),
  );
}
