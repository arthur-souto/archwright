import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { parseInline } from './rich-text';

interface InternalTarget {
  readonly path: string;
  readonly fragment: string | undefined;
}

@Component({
  selector: 'aw-rich-text',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rich-text.component.html',
  styleUrl: './rich-text.component.css',
})
export class RichTextComponent {
  readonly text = input.required<string>();

  protected readonly segments = computed(() => parseInline(this.text()));

  protected target(href: string): InternalTarget {
    const [path = '', fragment] = href.split('#');

    return { path: path === '' ? '.' : path, fragment };
  }

  protected bold(text: string): readonly { readonly strong: boolean; readonly value: string }[] {
    return text
      .split('**')
      .map((value, index) => ({ strong: index % 2 === 1, value }))
      .filter((part) => part.value !== '');
  }
}
