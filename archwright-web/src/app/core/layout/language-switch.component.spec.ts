import { TestBed } from '@angular/core/testing';
import { I18n } from '@core/i18n/i18n.service';
import { LanguageSwitchComponent } from './language-switch.component';

describe('LanguageSwitchComponent', () => {
  function render(): HTMLElement {
    const fixture = TestBed.createComponent(LanguageSwitchComponent);

    TestBed.tick();

    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    localStorage.clear();
  });

  it('abre em inglês e marca só o idioma ativo como pressionado', () => {
    const buttons = [...render().querySelectorAll('button')];

    expect(buttons.map((button) => button.textContent.trim())).toEqual(['EN', 'PT']);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(buttons.map((button) => button.getAttribute('lang'))).toEqual(['en', 'pt-BR']);
  });

  it('o grupo e os botões têm nome acessível no idioma ativo', () => {
    const element = render();

    expect(element.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Language');
    expect(element.querySelectorAll('button')[1]?.getAttribute('aria-label')).toBe(
      'PT, Português (Brasil)',
    );
  });

  it('clicar em PT troca o idioma, guarda a escolha e atualiza o grupo', () => {
    const element = render();

    element.querySelectorAll('button')[1]?.click();
    TestBed.tick();

    expect(TestBed.inject(I18n).locale()).toBe('pt-BR');
    expect(localStorage.getItem('aw.locale')).toBe('pt-BR');
    expect(element.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Idioma');
    expect(element.querySelectorAll('button')[1]?.getAttribute('aria-pressed')).toBe('true');
  });
});
