import { TestBed } from '@angular/core/testing';
import { IconComponent } from './icon.component';
import { ICON_PATHS } from './icons.generated';

describe('IconComponent', () => {
  it('desenha o path do ícone, escondido do leitor de tela', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'home');
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');

    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe(ICON_PATHS.home[0]);
  });

  it('usa o viewBox do próprio ícone quando ele não é de 20 px', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'github');
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');

    expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16');
  });

  it('todos os ícones registrados têm ao menos um path', () => {
    for (const paths of Object.values(ICON_PATHS)) {
      expect(paths.length).toBeGreaterThan(0);
    }
  });
});
