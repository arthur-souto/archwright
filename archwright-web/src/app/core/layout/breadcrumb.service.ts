import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import type { BreadcrumbItem } from '@shared/ui/breadcrumb/breadcrumb.component';

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly router = inject(Router);

  readonly items = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(undefined),
      map(() => this.build()),
    ),
    { initialValue: [] as readonly BreadcrumbItem[] },
  );

  private build(): readonly BreadcrumbItem[] {
    const crumbs: { label: string; link: string }[] = [];
    let path = '';
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;

    while (route) {
      path += route.url.map((segment) => `/${segment.path}`).join('');
      const crumb: unknown = route.data['crumb'];

      if (typeof crumb === 'string') {
        crumbs.push({ label: crumb, link: path || '/' });
      }

      route = route.firstChild;
    }

    if (crumbs.length === 0) {
      return [];
    }

    return [
      { label: 'Painel', link: '/' },
      ...crumbs.map((crumb, index) => ({
        label: crumb.label,
        link: index === crumbs.length - 1 ? undefined : crumb.link,
      })),
    ];
  }
}
