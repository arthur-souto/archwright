import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { SafeStorage } from '@core/storage/safe-storage.service';

export type Theme = 'light' | 'dark';

const KEY = 'aw.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(SafeStorage);
  private readonly themeState = signal<Theme>(this.initial());

  readonly theme = this.themeState.asReadonly();

  constructor() {
    effect(() => {
      this.document.documentElement.setAttribute('data-theme', this.themeState());
    });
  }

  toggle(): void {
    this.set(this.themeState() === 'dark' ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    this.themeState.set(theme);
    this.storage.write(KEY, theme);
  }

  private initial(): Theme {
    const stored = this.storage.read(KEY);

    if (stored === 'light' || stored === 'dark') {
      return stored;
    }

    const prefersDark = this.document.defaultView?.matchMedia(
      '(prefers-color-scheme: dark)',
    ).matches;

    return prefersDark === true ? 'dark' : 'light';
  }
}
