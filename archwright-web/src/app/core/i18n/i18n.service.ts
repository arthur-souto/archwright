import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { type MessageParams, formatMessage } from '@core/messages/messages.model';
import { SafeStorage } from '@core/storage/safe-storage.service';
import { DICTIONARIES } from './dictionary';
import type { MessageKey, PluralKey } from './dictionary/keys';
import { LOCALE_STORAGE_KEY, type Locale, parseLocale } from './locale';

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(SafeStorage);
  private readonly state = signal<Locale>(parseLocale(this.storage.read(LOCALE_STORAGE_KEY)));

  readonly locale = this.state.asReadonly();

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.state();
      this.document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', this.t('shell.metaDescription'));
    });
  }

  set(locale: Locale): void {
    this.state.set(locale);
    this.storage.write(LOCALE_STORAGE_KEY, locale);
  }

  t(key: MessageKey, params: MessageParams = {}): string {
    return formatMessage(DICTIONARIES[this.state()][key], params);
  }

  plural(base: PluralKey, count: number, params: MessageParams = {}): string {
    const category = new Intl.PluralRules(this.state()).select(count) === 'one' ? 'one' : 'other';
    const key = `${base}.${category}` as MessageKey;

    return formatMessage(DICTIONARIES[this.state()][key], { ...params, count });
  }

  date(value: Date, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.state(), options).format(value);
  }

  dateTime(iso: string): string {
    return this.date(new Date(iso), {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  dateOnly(iso: string): string {
    return this.date(new Date(iso), { year: 'numeric', month: '2-digit', day: '2-digit' });
  }

  timeOnly(iso: string): string {
    return this.date(new Date(iso), { hour: '2-digit', minute: '2-digit' });
  }

  isoDate(iso: string): string {
    return this.date(new Date(`${iso}T00:00:00Z`), {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    });
  }

  number(value: number): string {
    return new Intl.NumberFormat(this.state()).format(value);
  }
}
