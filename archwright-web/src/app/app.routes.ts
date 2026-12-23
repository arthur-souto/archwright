import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Painel',
    loadComponent: () =>
      import('@features/dashboard/feature/dashboard.page').then((module) => module.DashboardPage),
  },
  {
    path: 'projetos/novo',
    title: 'Novo projeto',
    data: { crumb: 'Novo projeto' },
    loadComponent: () =>
      import('@features/project-builder/feature/project-builder.page').then(
        (module) => module.ProjectBuilderPage,
      ),
  },
  {
    path: 'historico',
    title: 'Histórico',
    data: { crumb: 'Histórico' },
    loadComponent: () =>
      import('@features/history/feature/history.page').then((module) => module.HistoryPage),
  },
  {
    path: 'comecar',
    title: 'Começar',
    data: { crumb: 'Começar' },
    loadComponent: () =>
      import('@features/getting-started/feature/getting-started.page').then(
        (module) => module.GettingStartedPage,
      ),
  },
  {
    path: 'docs',
    title: 'Documentação',
    data: { crumb: 'Documentação' },
    loadComponent: () =>
      import('@features/docs/feature/docs.page').then((module) => module.DocsPage),
  },
  {
    path: 'sobre',
    title: 'Sobre',
    data: { crumb: 'Sobre' },
    loadComponent: () =>
      import('@features/about/feature/about.page').then((module) => module.AboutPage),
  },
  {
    path: '**',
    title: 'Página não encontrada',
    data: { crumb: 'Página não encontrada' },
    loadComponent: () =>
      import('@core/layout/not-found.page').then((module) => module.NotFoundPage),
  },
];
