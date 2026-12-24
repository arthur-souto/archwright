import { Injectable, inject } from '@angular/core';
import { I18n } from '@core/i18n/i18n.service';
import catalog from './messages.generated.json';
import { type MessageParams, formatMessage } from './messages.model';

const MESSAGES: Readonly<Record<string, Readonly<Record<string, string>>>> = catalog;

@Injectable({ providedIn: 'root' })
export class Messages {
  private readonly i18n = inject(I18n);

  text(key: string, params: MessageParams = {}): string {
    const template = this.current()[key];

    return template === undefined ? key : formatMessage(template, params);
  }

  has(key: string): boolean {
    return key in this.current();
  }

  violation(code: string, params: MessageParams = {}): string {
    return this.lookup(`violation.${code}`, code, params);
  }

  warning(code: string, params: MessageParams = {}): string {
    return this.lookup(`warning.${code}`, code, params);
  }

  private current(): Readonly<Record<string, string>> {
    return MESSAGES[this.i18n.locale()] ?? {};
  }

  private lookup(key: string, fallback: string, params: MessageParams): string {
    const template = this.current()[key];

    return template === undefined ? fallback : formatMessage(template, params);
  }
}
