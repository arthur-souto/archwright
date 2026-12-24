import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('usa o tema guardado', () => {
    localStorage.setItem('aw.theme', 'dark');

    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('alterna, aplica no documento e guarda a escolha', () => {
    localStorage.setItem('aw.theme', 'light');
    const theme = TestBed.inject(ThemeService);

    theme.toggle();
    TestBed.tick();

    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('aw.theme')).toBe('dark');

    theme.toggle();
    TestBed.tick();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('ignora um valor guardado inválido', () => {
    localStorage.setItem('aw.theme', 'roxo');

    expect(['light', 'dark']).toContain(TestBed.inject(ThemeService).theme());
  });
});
