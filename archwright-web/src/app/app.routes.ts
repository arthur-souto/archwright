import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: { titleKey: 'nav.dashboard' },
    loadComponent: () =>
      import('@features/dashboard/feature/dashboard.page').then((module) => module.DashboardPage),
  },
  {
    path: 'projetos/novo',
    data: { titleKey: 'nav.newProject', crumb: 'nav.newProject' },
    loadComponent: () =>
      import('@features/project-builder/feature/project-builder.page').then(
        (module) => module.ProjectBuilderPage,
      ),
  },
  {
    path: 'historico',
    data: { titleKey: 'nav.history', crumb: 'nav.history' },
    loadComponent: () =>
      import('@features/history/feature/history.page').then((module) => module.HistoryPage),
  },
  {
    path: 'comecar',
    data: { titleKey: 'nav.start', crumb: 'nav.start' },
    loadComponent: () =>
      import('@features/getting-started/feature/getting-started.page').then(
        (module) => module.GettingStartedPage,
      ),
  },
  {
    path: 'docs',
    data: { crumb: 'nav.docs' },
    children: [
      {
        path: '',
        pathMatch: 'full',
        data: { titleKey: 'nav.docs' },
        loadComponent: () =>
          import('@features/docs/feature/docs.page').then((module) => module.DocsPage),
      },
      {
        path: ':pagina',
        data: { docPage: true },
        loadComponent: () =>
          import('@features/docs/feature/doc.page').then((module) => module.DocPage),
      },
    ],
  },
  {
    path: 'sobre',
    data: { titleKey: 'nav.about', crumb: 'nav.about' },
    loadComponent: () =>
      import('@features/about/feature/about.page').then((module) => module.AboutPage),
  },
  {
    path: '**',
    data: { titleKey: 'notFound.title', crumb: 'notFound.title' },
    loadComponent: () =>
      import('@core/layout/not-found.page').then((module) => module.NotFoundPage),
  },
];
