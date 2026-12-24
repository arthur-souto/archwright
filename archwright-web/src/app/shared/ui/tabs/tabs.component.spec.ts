import { TestBed } from '@angular/core/testing';
import { TabsComponent, type TabItem } from './tabs.component';

describe('TabsComponent', () => {
  const TABS: readonly TabItem[] = [
    { id: 'a', label: 'Primeira' },
    { id: 'b', label: 'Segunda', badge: 3 },
    { id: 'c', label: 'Terceira', badge: 2, attention: true },
  ];

  function render(selected = 'a'): { root: HTMLElement; detect: () => void } {
    const fixture = TestBed.createComponent(TabsComponent);
    fixture.componentRef.setInput('tabs', TABS);
    fixture.componentRef.setInput('label', 'Exemplo');
    fixture.componentRef.setInput('selected', selected);
    fixture.detectChanges();

    return {
      root: fixture.nativeElement as HTMLElement,
      detect: () => {
        fixture.detectChanges();
      },
    };
  }

  it('só a aba com attention recebe o destaque na contagem', () => {
    const { root } = render();
    const counts = Array.from(root.querySelectorAll('.count'));

    expect(counts.map((count) => count.classList.contains('attention'))).toEqual([false, true]);
  });

  it('abas sem contagem não mostram número', () => {
    const { root } = render();

    expect(root.querySelectorAll('[role="tab"]')).toHaveLength(3);
    expect(root.querySelectorAll('.count')).toHaveLength(2);
  });

  it('as setas, Home e End movem a seleção e o foco', () => {
    const { root, detect } = render();
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    document.body.append(root);

    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    detect();
    expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);

    tabs[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    detect();
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');

    tabs[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    detect();
    expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
    root.remove();
  });

  it('só a aba selecionada entra na ordem de tabulação', () => {
    const { root } = render('b');
    const indexes = Array.from(root.querySelectorAll('[role="tab"]')).map((tab) =>
      tab.getAttribute('tabindex'),
    );

    expect(indexes).toEqual(['-1', '0', '-1']);
  });
});
