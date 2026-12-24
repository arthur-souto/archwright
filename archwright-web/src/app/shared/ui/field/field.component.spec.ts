import { TestBed } from '@angular/core/testing';
import type { Locale } from '@core/i18n/locale';
import { FieldComponent } from './field.component';

describe('FieldComponent', () => {
  function labelIn(locale: Locale): string {
    localStorage.setItem('aw.locale', locale);
    const fixture = TestBed.createComponent(FieldComponent);
    fixture.componentRef.setInput('label', 'Base package');
    fixture.componentRef.setInput('controlId', 'field-base-package');
    fixture.componentRef.setInput('optional', true);
    fixture.detectChanges();

    return (fixture.nativeElement as HTMLElement).querySelector('label')?.textContent ?? '';
  }

  it('em inglês marca o campo opcional sem texto em português', () => {
    const label = labelIn('en');

    expect(label).toContain('(optional)');
    expect(label).not.toContain('(opcional)');
  });

  it('em português marca o campo como opcional', () => {
    expect(labelIn('pt-BR')).toContain('(opcional)');
  });
});
