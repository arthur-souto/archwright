import { Pipe, type PipeTransform, inject } from '@angular/core';
import type { MessageParams } from '@core/messages/messages.model';
import type { MessageKey } from './dictionary/keys';
import { I18n } from './i18n.service';

@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(key: MessageKey, params: MessageParams = {}): string {
    return this.i18n.t(key, params);
  }
}
