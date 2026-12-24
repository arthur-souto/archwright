import { docPages } from './docs-content';

const DOC_PAGES = docPages('pt-BR');
import { normalize, searchDocs } from './docs-search';

describe('searchDocs', () => {
  it('busca sem acento e sem diferenciar maiúsculas', () => {
    expect(searchDocs(DOC_PAGES, 'dependencias').length).toBeGreaterThan(0);
    expect(searchDocs(DOC_PAGES, 'ARQUITETURA').length).toBeGreaterThan(0);
    expect(normalize('Dependências')).toBe('dependencias');
  });

  it('um resultado leva à página e à seção certas', () => {
    const hits = searchDocs(DOC_PAGES, 'banner-mode');
    const hit = hits.find((candidate) => candidate.slug === 'banner');

    expect(hit).toBeDefined();
    expect(hit?.anchor).toBe('com-logs-json');
    expect(hit?.snippet.toLowerCase()).toContain('banner-mode');
  });

  it('exige todos os termos no mesmo trecho', () => {
    expect(searchDocs(DOC_PAGES, 'traceId spanId').length).toBeGreaterThan(0);
    expect(searchDocs(DOC_PAGES, 'banner zzzinexistentezzz')).toEqual([]);
  });

  it('consulta curta ou vazia não devolve nada', () => {
    expect(searchDocs(DOC_PAGES, '')).toEqual([]);
    expect(searchDocs(DOC_PAGES, '  ')).toEqual([]);
    expect(searchDocs(DOC_PAGES, 'a')).toEqual([]);
  });

  it('o título da página também é encontrado, sem âncora', () => {
    const hit = searchDocs(DOC_PAGES, 'Perguntas frequentes').find(
      (candidate) => candidate.slug === 'perguntas-frequentes' && candidate.anchor === null,
    );

    expect(hit).toBeDefined();
  });

  it('limita a quantidade de resultados', () => {
    expect(searchDocs(DOC_PAGES, 'de').length).toBeLessThanOrEqual(20);
  });
});
