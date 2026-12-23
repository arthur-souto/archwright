import { failureFrom, filenameFrom, parseBody, retryAfterSeconds } from './api-failure';

describe('failureFrom', () => {
  it('status 0 é falha de rede', () => {
    expect(failureFrom(0, null, null)).toEqual({ kind: 'network' });
  });

  it('VALIDATION_FAILED traz as violações com params', () => {
    const body = {
      code: 'VALIDATION_FAILED',
      violations: [
        { code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} },
        { code: 'INVALID_MODULE_NAME', field: 'modules[1]', params: { name: 'X' } },
        { code: 'SEM_CAMPO' },
      ],
    };

    expect(failureFrom(400, null, body)).toEqual({
      kind: 'validation',
      violations: [
        { code: 'INVALID_ARTIFACT_ID', field: 'artifactId', params: {} },
        { code: 'INVALID_MODULE_NAME', field: 'modules[1]', params: { name: 'X' } },
      ],
    });
  });

  it('INVALID_JSON, 413, 503 e o resto', () => {
    expect(failureFrom(400, null, { code: 'INVALID_JSON' })).toEqual({ kind: 'invalid-json' });
    expect(failureFrom(413, null, { code: 'BODY_TOO_LARGE' })).toEqual({ kind: 'too-large' });
    expect(failureFrom(503, '7', { code: 'BUSY' })).toEqual({ kind: 'busy', retryAfterSeconds: 7 });
    expect(failureFrom(500, null, { code: 'INTERNAL_ERROR' })).toEqual({ kind: 'server' });
    expect(failureFrom(400, null, null)).toEqual({ kind: 'server' });
    expect(failureFrom(400, null, 'texto')).toEqual({ kind: 'server' });
  });
});

describe('failureFrom com a API iniciando', () => {
  it('502, 504 e 503 sem BUSY indicam que o gerador está iniciando', () => {
    expect(failureFrom(502, null, null)).toEqual({ kind: 'starting' });
    expect(failureFrom(504, null, '<html>timeout</html>')).toEqual({ kind: 'starting' });
    expect(failureFrom(503, '5', null)).toEqual({ kind: 'starting' });
    expect(failureFrom(503, '5', { code: 'OUTRO' })).toEqual({ kind: 'starting' });
  });

  it('503 com BUSY continua sendo ocupado, e 500 não é início', () => {
    expect(failureFrom(503, '2', { code: 'BUSY' })).toEqual({ kind: 'busy', retryAfterSeconds: 2 });
    expect(failureFrom(500, null, null)).toEqual({ kind: 'server' });
    expect(failureFrom(501, null, null)).toEqual({ kind: 'server' });
  });
});

describe('retryAfterSeconds', () => {
  it('usa o cabeçalho, com padrão e teto', () => {
    expect(retryAfterSeconds('5')).toBe(5);
    expect(retryAfterSeconds(null)).toBe(5);
    expect(retryAfterSeconds('abc')).toBe(5);
    expect(retryAfterSeconds('-3')).toBe(5);
    expect(retryAfterSeconds('9999')).toBe(30);
  });
});

describe('filenameFrom', () => {
  it('lê o nome do Content-Disposition', () => {
    expect(filenameFrom('attachment; filename="pedido-api.zip"', 'x.zip')).toBe('pedido-api.zip');
    expect(filenameFrom("attachment; filename*=UTF-8''pedido%20api.zip", 'x.zip')).toBe(
      'pedido api.zip',
    );
  });

  it('sem cabeçalho ou com nome vazio usa o nome de reserva', () => {
    expect(filenameFrom(null, 'reserva.zip')).toBe('reserva.zip');
    expect(filenameFrom('attachment', 'reserva.zip')).toBe('reserva.zip');
    expect(filenameFrom('attachment; filename="/"', 'reserva.zip')).toBe('reserva.zip');
  });

  it('remove separadores de caminho do nome', () => {
    expect(filenameFrom('attachment; filename="../../etc/passwd.zip"', 'x.zip')).toBe(
      '....etcpasswd.zip',
    );
  });

  it('um nome com % inválido não quebra', () => {
    expect(filenameFrom('attachment; filename="a%zz.zip"', 'x.zip')).toBe('a%zz.zip');
  });
});

describe('parseBody', () => {
  it('JSON inválido vira null', () => {
    expect(parseBody('{')).toBeNull();
    expect(parseBody('{"code":"X"}')).toEqual({ code: 'X' });
  });
});
