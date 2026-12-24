import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ButtonComponent } from './button.component';

@Component({
  imports: [ButtonComponent],
  template: `
    <button awButton variant="primary" size="lg" type="button">Gerar</button>
    <button awButton [iconOnly]="true" type="button" aria-label="Fechar">x</button>
    <a awButton variant="subtle" href="/">Ver</a>
  `,
})
class HostComponent {}

describe('ButtonComponent', () => {
  it('aplica a variante, o tamanho e o modo só com ícone', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const [primary, icon, link] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.aw-button'),
    );

    expect(primary?.classList.contains('aw-button-primary')).toBe(true);
    expect(primary?.classList.contains('aw-button-lg')).toBe(true);
    expect(icon?.classList.contains('aw-button-icon')).toBe(true);
    expect(link?.classList.contains('aw-button-subtle')).toBe(true);
    expect(primary?.textContent).toContain('Gerar');
  });
});
