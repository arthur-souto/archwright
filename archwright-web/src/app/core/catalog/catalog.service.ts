import { Injectable } from '@angular/core';
import catalogData from './catalog.generated.json';
import type { Catalog } from './catalog.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly catalog: Catalog = catalogData;
}
