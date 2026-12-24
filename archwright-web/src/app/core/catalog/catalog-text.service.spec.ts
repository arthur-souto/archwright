import { TestBed } from '@angular/core/testing';
import { I18n } from '@core/i18n/i18n.service';
import { CatalogText } from './catalog-text.service';
import { CatalogService } from './catalog.service';
import { EN_DEPENDENCIES, EN_EXTRAS, EN_GROUPS, EN_KITS, EN_RULES, EN_STYLES } from './catalog.en';

describe('CatalogText', () => {
  const catalog = (): ReturnType<typeof TestBed.inject<CatalogService>>['catalog'] =>
    TestBed.inject(CatalogService).catalog;

  it('a tradução em inglês cobre tudo o que o catálogo do motor traz', () => {
    const { architectureStyles, kits, dependencies, extras, fitnessRules } = catalog();
    const ruleIds = new Set(
      Object.values(fitnessRules).flatMap((groups) =>
        [...groups.base, ...Object.values(groups.byDependency).flat()].map((rule) => rule.id),
      ),
    );

    expect(Object.keys(EN_STYLES).sort()).toEqual(architectureStyles.map((s) => s.id).sort());
    expect(Object.keys(EN_KITS).sort()).toEqual(kits.map((kit) => kit.id).sort());
    expect(Object.keys(EN_DEPENDENCIES).sort()).toEqual(dependencies.map((d) => d.id).sort());
    expect(Object.keys(EN_EXTRAS).sort()).toEqual(extras.map((extra) => extra.id).sort());
    expect(Object.keys(EN_RULES).sort()).toEqual([...ruleIds].sort());
    expect(Object.keys(EN_GROUPS).sort()).toEqual(
      [...new Set(dependencies.map((d) => d.group))].sort(),
    );
  });

  it('em português devolve o texto do catálogo', () => {
    localStorage.setItem('aw.locale', 'pt-BR');
    const text = TestBed.inject(CatalogText);

    expect(text.styleLabel('HEXAGONAL_LAYERED')).toBe('Hexagonal em camadas');
    expect(text.dependencyLabel('jpa')).toBe('JPA + PostgreSQL');
    expect(text.groupLabel('Dados')).toBe('Dados');
    expect(text.kitLabel('BASIC')).toBe('Básico');
  });

  it('em inglês traduz estilos, kits, dependências, extras, grupos e regras', () => {
    localStorage.setItem('aw.locale', 'en');
    const text = TestBed.inject(CatalogText);

    expect(text.styleLabel('HEXAGONAL_LAYERED')).toBe('Layered hexagonal');
    expect(text.modulesLabel('HEXAGONAL_LAYERED')).toBe('Aggregates');
    expect(text.kitLabel('NONE')).toBe('None');
    expect(text.dependencyLabel('logs-json')).toBe('JSON logs + tracing');
    expect(text.dependencyDescription('web')).toBe('REST API with Spring MVC and Tomcat.');
    expect(text.groupLabel('Segurança')).toBe('Security');
    expect(text.extraLabel('github-actions')).toBe('GitHub Actions (CI)');
  });

  it('acompanha a troca de idioma e, para um id desconhecido, devolve o próprio id', () => {
    const i18n = TestBed.inject(I18n);
    const text = TestBed.inject(CatalogText);

    i18n.set('en');

    expect(text.styleLabel('HEXAGONAL_MODULAR')).toBe('Modular hexagonal');

    i18n.set('pt-BR');

    expect(text.styleLabel('HEXAGONAL_MODULAR')).toBe('Hexagonal modular');
    expect(text.styleLabel('OUTRO')).toBe('OUTRO');
    expect(text.dependencyLabel('desconhecida')).toBe('desconhecida');
  });
});
