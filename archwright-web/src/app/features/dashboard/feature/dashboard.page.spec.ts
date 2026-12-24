import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Clock } from '@core/time/clock';
import { DashboardPage } from './dashboard.page';

class FixedClock extends Clock {
  override todayIso(): string {
    return '2026-12-23';
  }
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('aw.locale', 'pt-BR');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Clock, useClass: FixedClock },
      ],
    });
  });

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra só dados reais: versão do Boot do catálogo, histórico vazio e estado da API', () => {
    const page = render();
    TestBed.inject(HttpTestingController).expectOne('/health').flush({ status: 'UP' });
    TestBed.tick();

    expect(page.querySelector('h1')?.textContent).toBe('Painel');
    expect(page.textContent).toContain('Spring Boot mais recente');
    expect(page.textContent).toMatch(/Linha \d+\.\d+ · suporte gratuito até \d{2}\/\d{2}\/\d{4}/);
    expect(page.textContent).toContain('Nenhum projeto gerado ainda');
    expect(page.textContent).toContain('Conectada');
    expect(page.querySelector('.stat-value')).not.toBeNull();
  });

  it('oferece os três modelos do desktop com link para o formulário', () => {
    const page = render();
    const cards = Array.from(page.querySelectorAll('aw-preset-card'));

    expect(cards.map((card) => card.querySelector('h3')?.textContent)).toEqual([
      'Monólito modular',
      'API em camadas',
      'API mínima, sem banco',
    ]);
    expect(cards[0]?.querySelector('a')?.getAttribute('href')).toBe(
      '/projetos/novo?modelo=modular-basic',
    );
  });

  it('lista os projetos recentes do histórico do navegador', () => {
    localStorage.setItem(
      'aw.history.v1',
      JSON.stringify([
        {
          id: '1',
          createdAt: '2026-12-22T12:00:00.000Z',
          fileCount: 10,
          choices: {
            artifactId: 'pedido-api',
            groupId: 'com.acme',
            basePackage: '',
            description: '',
            architectureStyle: 'HEXAGONAL_LAYERED',
            modules: [],
            bootVersion: '4.2.1',
            javaVersion: '25',
            kit: 'NONE',
            dependencies: ['web'],
            extras: [],
            fitnessFunctions: true,
            bannerText: '',
          },
        },
      ]),
    );

    const page = render();

    expect(page.querySelector('aw-recent-projects .name')?.textContent).toBe('pedido-api');
    expect(page.textContent).toContain('Hexagonal em camadas · Spring Boot 4.2.1');
  });

  it('avisa quando o navegador não deixa guardar o histórico', () => {
    localStorage.setItem('aw.history.v1', '{quebrado');

    expect(render().textContent).toContain('O histórico não está disponível');
  });

  it('o botão de verificar de novo fica desabilitado enquanto a API é consultada', () => {
    const page = render();
    const button = page.querySelector<HTMLButtonElement>('aw-api-status-card button');

    expect(button?.disabled).toBe(true);
  });
});
