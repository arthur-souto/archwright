import type { MessageKey } from '@core/i18n/dictionary/keys';
import type { I18n } from '@core/i18n/i18n.service';
import type { ApiFailure } from './api.model';

export type DisplayFailure = Exclude<ApiFailure['kind'], 'validation'>;

export const FAILURE_KEYS: Readonly<Record<DisplayFailure, MessageKey>> = {
  network: 'failure.network',
  server: 'failure.server',
  busy: 'failure.busy',
  starting: 'failure.starting',
  unavailable: 'failure.unavailable',
  'too-large': 'failure.tooLarge',
  'invalid-json': 'failure.invalidJson',
};

export function failureText(failure: ApiFailure | null, i18n: I18n): string {
  return failure === null || failure.kind === 'validation'
    ? ''
    : i18n.t(FAILURE_KEYS[failure.kind]);
}

export function formatBytes(bytes: number, i18n: I18n): string {
  if (bytes < 1024) {
    return i18n.t('size.bytes', { value: bytes });
  }

  const kilobytes = bytes / 1024;
  const format = (value: number): string =>
    new Intl.NumberFormat(i18n.locale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value);

  return kilobytes < 1024
    ? i18n.t('size.kilobytes', { value: format(kilobytes) })
    : i18n.t('size.megabytes', { value: format(kilobytes / 1024) });
}
