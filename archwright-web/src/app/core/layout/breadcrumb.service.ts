import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import { I18n } from '@core/i18n/i18n.service';
import { docTitleKey } from '@core/i18n/doc-slugs';
import type { BreadcrumbItem } from '@shared/ui/breadcrumb/breadcrumb.component';

interface Crumb {
  readonly key: MessageKey;
  readonly link: string;
}

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  private readonly crumbs = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(undefined),
      map(() => this.build()),
    ),
    { initialValue: [] as readonly Crumb[] },
  );

  readonly items = computed<readonly BreadcrumbItem[]>(() => {
    const crumbs = this.crumbs();

    if (crumbs.length === 0) {
      return [];
    }

    return [
      { label: this.i18n.t('nav.dashboard'), link: '/' },
      ...crumbs.map((crumb, index) => ({
        label: this.i18n.t(crumb.key),
        link: index === crumbs.length - 1 ? undefined : crumb.link,
      })),
    ];
  });

  private build(): readonly Crumb[] {
    const crumbs: Crumb[] = [];
    let path = '';
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;

    while (route) {
      path += route.url.map((segment) => `/${segment.path}`).join('');
      const crumb: unknown = route.routeConfig?.data?.['crumb'];

      if (typeof crumb === 'string') {
        crumbs.push({ key: crumb as MessageKey, link: path || '/' });
      }

      if (route.data['docPage'] === true) {
        crumbs.push({
          key: docTitleKey(route.paramMap.get('pagina')) ?? 'notFound.title',
          link: path,
        });
      }

      route = route.firstChild;
    }

    return crumbs;
  }
}
