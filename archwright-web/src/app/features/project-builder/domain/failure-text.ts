import type { ApiFailure } from './api.model';

export type DisplayFailure = Exclude<ApiFailure['kind'], 'validation'>;

export const FAILURE_TEXT: Readonly<Record<DisplayFailure, string>> = {
  network: 'Não foi possível falar com o gerador. Confira sua conexão e tente de novo.',
  server: 'O gerador teve um problema. Tente de novo em instantes.',
  busy: 'O gerador está ocupado no momento. Tente de novo em alguns segundos.',
  starting: 'Preparando o gerador...',
  unavailable: 'O gerador não ficou pronto em 2 minutos. Tente de novo em instantes.',
  'too-large': 'O pedido é maior do que o gerador aceita. Reduza os textos e tente de novo.',
  'invalid-json': 'O pedido saiu em um formato que o gerador não entendeu. Recarregue a página.',
};

export function failureText(failure: ApiFailure | null): string {
  return failure === null || failure.kind === 'validation' ? '' : FAILURE_TEXT[failure.kind];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }

  const kilobytes = bytes / 1024;

  return kilobytes < 1024
    ? `${kilobytes.toFixed(1).replace('.', ',')} KB`
    : `${(kilobytes / 1024).toFixed(1).replace('.', ',')} MB`;
}
