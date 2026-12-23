import type { ActivatedRouteSnapshot, Routes } from '@angular/router';
async function docTitle(route: ActivatedRouteSnapshot): Promise<string> {
  const { findDocPage } = await import('@features/docs/domain/docs-content');

  return findDocPage(route.paramMap.get('pagina'))?.title ?? 'Página não encontrada';
}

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
    data: { crumb: 'Documentação' },
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Documentação',
        loadComponent: () =>
          import('@features/docs/feature/docs.page').then((module) => module.DocsPage),
      },
      {
        path: ':pagina',
        title: docTitle,
        resolve: { crumb: docTitle },
        loadComponent: () =>
          import('@features/docs/feature/doc.page').then((module) => module.DocPage),
      },
    ],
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
