import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import catalogData from '@core/catalog/catalog.generated.json';
import type { Catalog } from '@core/catalog/catalog.model';
import { rulesFor } from '../domain/dependency-rules';
import { ProjectBuilderPage } from './project-builder.page';

const catalog: Catalog = catalogData;

describe('ProjectBuilderPage: regras de arquitetura', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('aw.locale', 'pt-BR');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function render(): { root: HTMLElement; detect: () => void } {
    const fixture = TestBed.createComponent(ProjectBuilderPage);
    fixture.detectChanges();

    return {
      root: fixture.nativeElement as HTMLElement,
      detect: () => {
        fixture.detectChanges();
      },
    };
  }

  function total(style: string, dependencies: readonly string[]): number {
    return rulesFor(catalog, style, dependencies).length;
  }

  it('a lista vem recolhida, com o total real de regras no rótulo', () => {
    const { root } = render();
    const details = root.querySelector<HTMLDetailsElement>('details.rules');
    const expected = total('HEXAGONAL_MODULAR', [
      'web',
      'validation',
      'actuator',
      'jpa',
      'flyway',
      'lombok',
    ]);

    if (details === null) {
      throw new Error('A lista de regras não foi renderizada.');
    }

    expect(details.open).toBe(false);
    expect(details.querySelector('summary')?.textContent.trim()).toBe(
      `Ver as ${String(expected)} regras`,
    );
    expect(details.querySelectorAll('li')).toHaveLength(expected);
  });

  it('o total acompanha as dependências escolhidas', () => {
    const { root, detect } = render();
    const before = root.querySelector('details.rules summary')?.textContent.trim();
    const jpa = Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find(
      (input) => input.closest('label')?.textContent.includes('JPA + PostgreSQL'),
    );

    jpa?.click();
    detect();
    const after = root.querySelector('details.rules summary')?.textContent.trim();

    expect(after).not.toBe(before);
    expect(after).toBe(
      `Ver as ${String(total('HEXAGONAL_MODULAR', ['web', 'validation', 'actuator', 'flyway', 'lombok']))} regras`,
    );
  });

  it('desligar as fitness functions faz a lista sumir, e religar a deixa recolhida de novo', () => {
    const { root, detect } = render();
    const toggle = root.querySelector<HTMLInputElement>(
      'input[formControlName="fitnessFunctions"]',
    );
    const open = root.querySelector<HTMLDetailsElement>('details.rules');

    if (open) {
      open.open = true;
    }

    toggle?.click();
    detect();
    expect(root.querySelector('details.rules')).toBeNull();

    toggle?.click();
    detect();
    expect(root.querySelector<HTMLDetailsElement>('details.rules')?.open).toBe(false);
  });
});
