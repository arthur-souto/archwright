import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { BreadcrumbService } from './breadcrumb.service';

@Component({ template: '' })
class BlankPage {}

describe('BreadcrumbService', () => {
  beforeEach(() => {
    const docs = routes.find((route) => route.path === 'docs');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            ...docs,
            children: (docs?.children ?? []).map((child) => ({
              path: child.path ?? '',
              data: child.data ?? {},
              component: BlankPage,
            })),
          },
        ]),
      ],
    });
  });

  async function labelsAt(url: string): Promise<readonly string[]> {
    const service = TestBed.inject(BreadcrumbService);
    await RouterTestingHarness.create(url);
    expect(TestBed.inject(Router).url).toBe(url);

    return service.items().map((item) => item.label);
  }

  it('na capa da documentação não repete o item', async () => {
    expect(await labelsAt('/docs')).toHaveLength(2);
  });

  it('numa página da documentação tem painel, documentação e a página', async () => {
    const labels = await labelsAt('/docs/banner');

    expect(new Set(labels).size).toBe(3);
  });
});
