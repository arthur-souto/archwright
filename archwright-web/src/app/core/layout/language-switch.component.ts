import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LOCALES, type Locale } from '@core/i18n/locale';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { MessageKey } from '@core/i18n/dictionary/keys';

interface LanguageOption {
  readonly locale: Locale;
  readonly code: string;
  readonly name: MessageKey;
}

const OPTIONS: readonly LanguageOption[] = [
  { locale: LOCALES[0] ?? 'en', code: 'EN', name: 'shell.languageEn' },
  { locale: LOCALES[1] ?? 'pt-BR', code: 'PT', name: 'shell.languagePt' },
];

@Component({
  selector: 'aw-language-switch',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './language-switch.component.html',
  styleUrl: './language-switch.component.css',
})
export class LanguageSwitchComponent {
  protected readonly i18n = inject(I18n);
  protected readonly options = OPTIONS;
}
