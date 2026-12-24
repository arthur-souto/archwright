import { Injectable } from '@angular/core';
import catalog from './messages.generated.json';
import { type MessageParams, formatMessage } from './messages.model';

const MESSAGES: Readonly<Record<string, string>> = catalog;

@Injectable({ providedIn: 'root' })
export class Messages {
  text(key: string, params: MessageParams = {}): string {
    const template = MESSAGES[key];

    return template === undefined ? key : formatMessage(template, params);
  }

  has(key: string): boolean {
    return key in MESSAGES;
  }

  violation(code: string, params: MessageParams = {}): string {
    return this.lookup(`violation.${code}`, code, params);
  }

  warning(code: string, params: MessageParams = {}): string {
    return this.lookup(`warning.${code}`, code, params);
  }

  private lookup(key: string, fallback: string, params: MessageParams): string {
    const template = MESSAGES[key];

    return template === undefined ? fallback : formatMessage(template, params);
  }
}
