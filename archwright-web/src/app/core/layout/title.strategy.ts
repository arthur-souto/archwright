import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import { I18n } from '@core/i18n/i18n.service';
import { docTitleKey } from '@core/i18n/doc-slugs';

@Injectable({ providedIn: 'root' })
export class AwTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18n);
  private snapshot: RouterStateSnapshot | null = null;

  constructor() {
    super();
    effect(() => {
      this.i18n.locale();
      this.apply();
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.snapshot = snapshot;
    this.apply();
  }

  private apply(): void {
    if (this.snapshot === null) {
      return;
    }

    const key = this.keyOf(this.snapshot.root);

    this.title.setTitle(key === null ? 'Archwright' : `${this.i18n.t(key)} · Archwright`);
  }

  private keyOf(root: ActivatedRouteSnapshot): MessageKey | null {
    let key: MessageKey | null = null;
    let route: ActivatedRouteSnapshot | null = root;

    while (route) {
      const titleKey: unknown = route.data['titleKey'];

      if (typeof titleKey === 'string') {
        key = titleKey as MessageKey;
      }

      if (route.data['docPage'] === true) {
        key = docTitleKey(route.paramMap.get('pagina')) ?? 'notFound.title';
      }

      route = route.firstChild;
    }

    return key;
  }
}
