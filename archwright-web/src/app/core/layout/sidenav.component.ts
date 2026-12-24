import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { MessageKey } from '@core/i18n/dictionary/keys';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import type { IconName } from '@shared/ui/icon/icons.generated';

interface NavItem {
  readonly label: MessageKey;
  readonly link: string;
  readonly icon: IconName;
  readonly exact: boolean;
}

interface NavGroup {
  readonly label: MessageKey;
  readonly items: readonly NavItem[];
}

@Component({
  selector: 'aw-sidenav',
  imports: [IconComponent, RouterLink, RouterLinkActive, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidenav.component.html',
  styleUrl: './sidenav.component.css',
  host: { '[class.collapsed]': 'collapsed()' },
})
export class SidenavComponent {
  readonly collapsed = input(false);

  protected readonly groups: readonly NavGroup[] = [
    {
      label: 'nav.group.generate',
      items: [
        { label: 'nav.dashboard', link: '/', icon: 'home', exact: true },
        { label: 'nav.newProject', link: '/projetos/novo', icon: 'add', exact: false },
        { label: 'nav.history', link: '/historico', icon: 'history', exact: false },
      ],
    },
    {
      label: 'nav.group.learn',
      items: [
        { label: 'nav.start', link: '/comecar', icon: 'rocket', exact: false },
        { label: 'nav.docs', link: '/docs', icon: 'book', exact: false },
        { label: 'nav.about', link: '/sobre', icon: 'info', exact: false },
      ],
    },
  ];
}
