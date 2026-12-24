import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { BreadcrumbComponent } from '@shared/ui/breadcrumb/breadcrumb.component';
import { ToastHostComponent } from '@shared/ui/toast/toast-host.component';
import { BreadcrumbService } from './breadcrumb.service';
import { LayoutService } from './layout.service';
import { SidenavComponent } from './sidenav.component';
import { TopbarComponent } from './topbar.component';

@Component({
  selector: 'aw-shell',
  imports: [
    A11yModule,
    BreadcrumbComponent,
    RouterOutlet,
    SidenavComponent,
    ToastHostComponent,
    TopbarComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
  host: { '(document:keydown.escape)': 'layout.closeMobileNav()' },
})
export class ShellComponent {
  protected readonly layout = inject(LayoutService);
  protected readonly breadcrumbs = inject(BreadcrumbService);
  private readonly router = inject(Router);

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.layout.closeMobileNav();
      });

    effect(() => {
      if (!this.layout.mobile()) {
        this.layout.closeMobileNav();
      }
    });
  }
}
