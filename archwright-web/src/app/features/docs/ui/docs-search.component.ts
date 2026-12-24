import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { FieldComponent } from '@shared/ui/field/field.component';
import { docPages } from '../domain/docs-content';
import { searchDocs } from '../domain/docs-search';

@Component({
  selector: 'aw-docs-search',
  imports: [FieldComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './docs-search.component.html',
  styleUrl: './docs-search.component.css',
})
export class DocsSearchComponent {
  protected readonly i18n = inject(I18n);

  readonly idPrefix = input('docs');

  protected readonly query = signal('');
  protected readonly hits = computed(() => searchDocs(docPages(this.i18n.locale()), this.query()));
  protected readonly searching = computed(() => this.query().trim().length > 1);
  protected readonly summary = computed(() => {
    const total = this.hits().length;

    return total === 0
      ? this.i18n.t('docs.search.none')
      : this.i18n.plural('docs.search.count', total);
  });

  protected update(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected clear(): void {
    this.query.set('');
  }
}
