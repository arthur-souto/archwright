import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
} from '@angular/core';

export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly badge?: number;
  readonly attention?: boolean;
}

@Component({
  selector: 'aw-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.css',
})
export class TabsComponent {
  readonly tabs = input.required<readonly TabItem[]>();
  readonly label = input.required<string>();
  readonly idPrefix = input('tab');
  readonly selected = model.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      this.selected();
      this.revealSelected();
    });
  }

  protected readonly activeIndex = computed(() =>
    Math.max(
      0,
      this.tabs().findIndex((tab) => tab.id === this.selected()),
    ),
  );

  protected tabId(id: string): string {
    return `${this.idPrefix()}-${id}`;
  }

  protected panelId(id: string): string {
    return `${this.idPrefix()}-panel-${id}`;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.tabs().length;
    const current = this.activeIndex();
    const next = this.nextIndex(event.key, current, count);

    if (next === null) {
      return;
    }

    event.preventDefault();
    const tab = this.tabs()[next];

    if (tab) {
      this.selected.set(tab.id);
      document.getElementById(this.tabId(tab.id))?.focus();
    }
  }

  private nextIndex(key: string, current: number, count: number): number | null {
    switch (key) {
      case 'ArrowRight':
        return (current + 1) % count;
      case 'ArrowLeft':
        return (current - 1 + count) % count;
      case 'Home':
        return 0;
      case 'End':
        return count - 1;
      default:
        return null;
    }
  }

  private revealSelected(): void {
    const list = this.host.nativeElement.querySelector<HTMLElement>('.list');
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');

    if (!list || !tab) {
      return;
    }

    const margin = 24;
    const start = tab.offsetLeft - margin;
    const end = tab.offsetLeft + tab.offsetWidth + margin - list.clientWidth;

    if (start < list.scrollLeft) {
      list.scrollLeft = Math.max(0, start);
    } else if (end > list.scrollLeft) {
      list.scrollLeft = end;
    }
  }
}
