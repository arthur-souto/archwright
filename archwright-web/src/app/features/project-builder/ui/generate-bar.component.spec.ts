import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GenerateBarComponent } from './generate-bar.component';

describe('GenerateBarComponent', () => {
  function render(inputs: Record<string, unknown>): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GenerateBarComponent);
    fixture.componentRef.setInput('formId', 'project-form');

    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }

    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('parado, só oferece gerar e o botão liga ao formulário pelo id', () => {
    const bar = render({});
    const button = bar.querySelector('button[type="submit"]');

    expect(button?.textContent).toContain('Gerar projeto');
    expect(button?.getAttribute('form')).toBe('project-form');
    expect(bar.textContent).toContain('O projeto é baixado em um ZIP');
  });

  it('gerando: avisa e desativa o botão', () => {
    const bar = render({ generating: true });
    const button = bar.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(bar.textContent).toContain('Gerando o projeto...');
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute('aria-busy')).toBe('true');
  });

  it('erros: mostra o total no singular e no plural e oferece ir ao primeiro', () => {
    expect(render({ errorCount: 1 }).textContent).toContain('1 campo com erro');

    TestBed.resetTestingModule();
    const bar = render({ errorCount: 3 });

    expect(bar.textContent).toContain('3 campos com erro');
    expect(bar.textContent).toContain('Ir ao primeiro erro');
  });

  it('falha: mostra o texto e o botão de tentar de novo, e a falha vence os erros', () => {
    const bar = render({ failureText: 'O gerador teve um problema.', errorCount: 2 });

    expect(bar.textContent).toContain('Não foi possível gerar.');
    expect(bar.textContent).toContain('O gerador teve um problema.');
    expect(bar.textContent).toContain('Tentar de novo');
    expect(bar.textContent).not.toContain('campos com erro');
  });

  it('concluído: mostra arquivo, total, tamanho e o caminho para os próximos passos', () => {
    const bar = render({
      generated: {
        filename: 'pedido-api.zip',
        bytes: 2048,
        fileCount: 56,
        artifactId: 'pedido-api',
      },
    });

    expect(bar.textContent).toContain('Projeto gerado');
    expect(bar.textContent).toContain('pedido-api.zip');
    expect(bar.textContent).toContain('56 arquivos');
    expect(bar.textContent).toContain('2,0 KB');
    expect(bar.querySelector('a')?.getAttribute('href')).toBe('/comecar');
  });

  it('sem total de arquivos, não inventa o número', () => {
    const bar = render({
      generated: { filename: 'x.zip', bytes: 10, fileCount: null, artifactId: 'x' },
    });

    expect(bar.textContent).not.toContain('arquivos');
  });

  it('flutuante marca a classe que reserva espaço de rolagem', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GenerateBarComponent);
    fixture.componentRef.setInput('formId', 'f');
    fixture.componentRef.setInput('floating', true);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).classList.contains('aw-fixed-action-bar')).toBe(
      true,
    );
  });
});

describe('GenerateBarComponent com o gerador iniciando', () => {
  it('gerando sem preparo mostra a mensagem comum, e com preparo avisa do 1 minuto', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GenerateBarComponent);
    fixture.componentRef.setInput('formId', 'f');
    fixture.componentRef.setInput('generating', true);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain('Gerando o projeto...');
    expect(root.textContent).not.toContain('Preparando o gerador');

    fixture.componentRef.setInput('preparing', true);
    fixture.detectChanges();

    expect(root.textContent).toContain('Preparando o gerador... isso leva cerca de 1 minuto.');
    expect(root.textContent).not.toContain('Gerando o projeto...');
  });
});
