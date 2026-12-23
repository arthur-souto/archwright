import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AlertComponent } from './alert.component';

@Component({
  imports: [AlertComponent],
  template: `
    <aw-alert tone="danger" heading="Falhou">Detalhe do erro</aw-alert>
    <aw-alert tone="info">Só informação</aw-alert>
  `,
})
class HostComponent {}

describe('AlertComponent', () => {
  it('erro usa role alert; os demais usam status', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const alerts = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('aw-alert'));

    expect(alerts[0]?.getAttribute('role')).toBe('alert');
    expect(alerts[0]?.textContent).toContain('Falhou');
    expect(alerts[0]?.textContent).toContain('Detalhe do erro');
    expect(alerts[1]?.getAttribute('role')).toBe('status');
    expect(alerts[1]?.querySelector('.title')).toBeNull();
  });
});
