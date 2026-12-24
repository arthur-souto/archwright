import { TestBed } from '@angular/core/testing';
import { Messages } from '@core/messages/messages.service';
import { DICTIONARIES } from './dictionary';
import { I18n } from './i18n.service';
import { DEFAULT_LOCALE, LOCALES, parseLocale } from './locale';

function placeholders(text: string): string {
  return [...text.matchAll(/\{(\w+)\}/g)]
    .map((match) => match[1])
    .sort()
    .join(',');
}

describe('idioma padrão', () => {
  it('o padrão é o inglês', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(parseLocale(null)).toBe('en');
    expect(parseLocale('fr')).toBe('en');
    expect(parseLocale('pt-BR')).toBe('pt-BR');
  });

  it('sem preferência guardada, o site abre em inglês', () => {
    localStorage.clear();

    const i18n = TestBed.inject(I18n);

    expect(i18n.locale()).toBe('en');
    expect(i18n.t('nav.dashboard')).toBe('Dashboard');
  });
});

describe('I18n', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('troca de idioma, guarda a escolha e atualiza o atributo lang', () => {
    const i18n = TestBed.inject(I18n);

    i18n.set('pt-BR');
    TestBed.tick();

    expect(i18n.t('nav.dashboard')).toBe('Painel');
    expect(localStorage.getItem('aw.locale')).toBe('pt-BR');
    expect(document.documentElement.lang).toBe('pt-BR');

    i18n.set('en');
    TestBed.tick();

    expect(document.documentElement.lang).toBe('en');
  });

  it('lembra o idioma da última visita', () => {
    localStorage.setItem('aw.locale', 'pt-BR');

    expect(TestBed.inject(I18n).locale()).toBe('pt-BR');
  });

  it('ignora um valor guardado que não é um idioma conhecido', () => {
    localStorage.setItem('aw.locale', 'klingon');

    expect(TestBed.inject(I18n).locale()).toBe('en');
  });

  it('troca os marcadores e escolhe o singular ou o plural do idioma', () => {
    const i18n = TestBed.inject(I18n);

    expect(i18n.t('recent.springBoot', { version: '4.2.1' })).toBe('Spring Boot 4.2.1');
    expect(i18n.plural('preset.dependencies', 1)).toBe('1 dependency');
    expect(i18n.plural('preset.dependencies', 6)).toBe('6 dependencies');

    i18n.set('pt-BR');

    expect(i18n.plural('preset.dependencies', 1)).toBe('1 dependência');
    expect(i18n.plural('preset.dependencies', 6)).toBe('6 dependências');
  });

  it('formata datas e números no formato do idioma', () => {
    const i18n = TestBed.inject(I18n);

    expect(i18n.isoDate('2027-12-31')).toBe('12/31/2027');
    expect(i18n.number(1356)).toBe('1,356');

    i18n.set('pt-BR');

    expect(i18n.isoDate('2027-12-31')).toBe('31/12/2027');
    expect(i18n.number(1356)).toBe('1.356');
  });

  it('as mensagens do motor acompanham o idioma', () => {
    const i18n = TestBed.inject(I18n);
    const messages = TestBed.inject(Messages);

    expect(messages.violation('INCOMPATIBLE_JAVA_VERSION', { boot: '4.2.1', min: '17' })).toBe(
      'Spring Boot 4.2.1 requires Java 17 or higher.',
    );

    i18n.set('pt-BR');

    expect(messages.violation('INCOMPATIBLE_JAVA_VERSION', { boot: '4.2.1', min: '17' })).toBe(
      'O Spring Boot 4.2.1 exige Java 17 ou superior.',
    );
  });
});

describe('dicionários', () => {
  const english = DICTIONARIES.en;
  const portuguese = DICTIONARIES['pt-BR'];

  it('inglês e português têm exatamente as mesmas chaves', () => {
    expect(Object.keys(portuguese).sort()).toEqual(Object.keys(english).sort());
  });

  it('nenhuma tradução fica vazia', () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
        expect(value.trim(), `${locale}: ${key}`).not.toBe('');
      }
    }
  });

  it('os marcadores {..} são os mesmos nos dois idiomas', () => {
    for (const key of Object.keys(english) as (keyof typeof english)[]) {
      expect(placeholders(portuguese[key]), key).toBe(placeholders(english[key]));
    }
  });

  it('as chaves com plural têm singular e plural nos dois idiomas', () => {
    for (const locale of LOCALES) {
      const keys = Object.keys(DICTIONARIES[locale]);

      for (const key of keys.filter((item) => item.endsWith('.one'))) {
        expect(keys, `${locale}: ${key}`).toContain(key.replace(/\.one$/, '.other'));
      }
    }
  });
});
