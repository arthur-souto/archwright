import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@shared/ui/icon/icon.component';
import type { IconName } from '@shared/ui/icon/icons.generated';

interface NavItem {
  readonly label: string;
  readonly link: string;
  readonly icon: IconName;
  readonly exact: boolean;
}

interface NavGroup {
  readonly label: string;
  readonly items: readonly NavItem[];
}

@Component({
  selector: 'aw-sidenav',
  imports: [IconComponent, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidenav.component.html',
  styleUrl: './sidenav.component.css',
  host: { '[class.collapsed]': 'collapsed()' },
})
export class SidenavComponent {
  readonly collapsed = input(false);

  protected readonly groups: readonly NavGroup[] = [
    {
      label: 'Gerar',
      items: [
        { label: 'Painel', link: '/', icon: 'home', exact: true },
        { label: 'Novo projeto', link: '/projetos/novo', icon: 'add', exact: false },
        { label: 'Histórico', link: '/historico', icon: 'history', exact: false },
      ],
    },
    {
      label: 'Aprender',
      items: [
        { label: 'Começar', link: '/comecar', icon: 'rocket', exact: false },
        { label: 'Documentação', link: '/docs', icon: 'book', exact: false },
        { label: 'Sobre', link: '/sobre', icon: 'info', exact: false },
      ],
    },
  ];
}
