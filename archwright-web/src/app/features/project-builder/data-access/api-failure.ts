import type { ApiFailure, Violation } from '../domain/api.model';

const DEFAULT_RETRY_SECONDS = 5;
const MAX_RETRY_SECONDS = 30;

export class ApiError extends Error {
  constructor(readonly failure: ApiFailure) {
    super(failure.kind);
    this.name = 'ApiError';
  }
}

export function retryAfterSeconds(header: string | null): number {
  const parsed = Number.parseInt(header ?? '', 10);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_RETRY_SECONDS;
  }

  return Math.min(parsed, MAX_RETRY_SECONDS);
}

export function failureFrom(status: number, retryAfter: string | null, body: unknown): ApiFailure {
  if (status === 0) {
    return { kind: 'network' };
  }

  const code = codeOf(body);

  if (status === 400 && code === 'VALIDATION_FAILED') {
    return { kind: 'validation', violations: violationsOf(body) };
  }

  if (status === 400 && code === 'INVALID_JSON') {
    return { kind: 'invalid-json' };
  }

  if (status === 413) {
    return { kind: 'too-large' };
  }

  if (status === 503 && code === 'BUSY') {
    return { kind: 'busy', retryAfterSeconds: retryAfterSeconds(retryAfter) };
  }

  if (status === 502 || status === 503 || status === 504) {
    return { kind: 'starting' };
  }

  return { kind: 'server' };
}

export function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function codeOf(body: unknown): string | null {
  if (typeof body === 'object' && body !== null && 'code' in body) {
    return typeof body.code === 'string' ? body.code : null;
  }

  return null;
}

function violationsOf(body: unknown): readonly Violation[] {
  if (typeof body !== 'object' || body === null || !('violations' in body)) {
    return [];
  }

  const list: unknown = body.violations;

  return Array.isArray(list) ? list.filter(isViolation).map(normalize) : [];
}

function isViolation(value: unknown): value is Violation {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof value.code === 'string' &&
    'field' in value &&
    typeof value.field === 'string'
  );
}

function normalize(violation: Violation): Violation {
  const params: unknown = violation.params;

  return {
    code: violation.code,
    field: violation.field,
    params:
      typeof params === 'object' && params !== null
        ? Object.fromEntries(Object.entries(params))
        : {},
  };
}

export function filenameFrom(disposition: string | null, fallback: string): string {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition ?? '');
  const raw = match?.[1];

  if (raw === undefined) {
    return fallback;
  }

  const name = safeDecode(raw).replace(/[\\/]/g, '').trim();

  return name === '' ? fallback : name;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
