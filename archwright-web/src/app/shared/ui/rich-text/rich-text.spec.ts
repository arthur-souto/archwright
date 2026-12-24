import { parseInline, plainText } from './rich-text';

describe('parseInline', () => {
  it('separa texto, código e link', () => {
    expect(parseInline('Use `./mvnw verify` ou veja [Começar](/comecar).')).toEqual([
      { kind: 'text', text: 'Use ' },
      { kind: 'code', text: './mvnw verify' },
      { kind: 'text', text: ' ou veja ' },
      { kind: 'link', text: 'Começar', href: '/comecar', internal: true },
      { kind: 'text', text: '.' },
    ]);
  });

  it('links https são externos e âncoras da própria página são internas', () => {
    expect(parseInline('[site](https://exemplo.com) [aqui](#secao)')).toEqual([
      { kind: 'link', text: 'site', href: 'https://exemplo.com', internal: false },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'aqui', href: '#secao', internal: false },
    ]);
  });

  it('recusa destinos perigosos: nunca vira link e o texto volta inteiro', () => {
    for (const href of [
      'javascript:alert(1)',
      'http://inseguro.com',
      '//outro.com',
      'data:text/html,x',
    ]) {
      const source = `[clique](${href})`;
      const segments = parseInline(source);

      expect(
        segments.some((segment) => segment.kind === 'link'),
        href,
      ).toBe(false);
      expect(segments.map((segment) => segment.text).join(''), href).toBe(source);
    }
  });

  it('texto puro volta inteiro, e o vazio não gera segmentos', () => {
    expect(parseInline('só texto')).toEqual([{ kind: 'text', text: 'só texto' }]);
    expect(parseInline('')).toEqual([]);
  });

  it('plainText tira a marcação', () => {
    expect(plainText('Veja `x` em [Docs](/docs).')).toBe('Veja x em Docs.');
  });
});
