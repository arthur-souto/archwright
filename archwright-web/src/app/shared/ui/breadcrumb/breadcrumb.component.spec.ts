import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BreadcrumbComponent } from './breadcrumb.component';

describe('BreadcrumbComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('o último item é a página atual e os anteriores são links', () => {
    const fixture = TestBed.createComponent(BreadcrumbComponent);
    fixture.componentRef.setInput('items', [
      { label: 'Painel', link: '/' },
      { label: 'Histórico' },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('nav')?.getAttribute('aria-label')).toBe('Trilha de navegação');
    expect(root.querySelectorAll('a')).toHaveLength(1);
    expect(root.querySelector('[aria-current="page"]')?.textContent).toBe('Histórico');
  });

  it('sem itens não renderiza nada', () => {
    const fixture = TestBed.createComponent(BreadcrumbComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
  });
});
