import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FieldComponent } from '@shared/ui/field/field.component';
import { DOC_PAGES } from '../domain/docs-content';
import { searchDocs } from '../domain/docs-search';

@Component({
  selector: 'aw-docs-search',
  imports: [FieldComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './docs-search.component.html',
  styleUrl: './docs-search.component.css',
})
export class DocsSearchComponent {
  readonly idPrefix = input('docs');

  protected readonly query = signal('');
  protected readonly hits = computed(() => searchDocs(DOC_PAGES, this.query()));
  protected readonly searching = computed(() => this.query().trim().length > 1);
  protected readonly summary = computed(() => {
    const total = this.hits().length;

    return total === 0
      ? 'Nenhum resultado.'
      : `${String(total)} ${total === 1 ? 'resultado' : 'resultados'}.`;
  });

  protected update(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected clear(): void {
    this.query.set('');
  }
}
