import { Injectable, computed, inject } from '@angular/core';
import { CatalogService } from '@core/catalog/catalog.service';
import { ApiStatus } from '@core/http/api-status.service';
import { ProjectHistory } from '@core/storage/project-history.service';
import { Clock } from '@core/time/clock';
import { bootSummary, recentProjects } from '../domain/dashboard.model';

const RECENT_LIMIT = 5;

@Injectable()
export class DashboardStore {
  private readonly catalogService = inject(CatalogService);
  private readonly status = inject(ApiStatus);
  private readonly history = inject(ProjectHistory);
  private readonly clock = inject(Clock);

  readonly apiState = this.status.state;
  readonly catalog = this.catalogService.catalog;
  readonly boot = computed(() => bootSummary(this.catalog, this.clock.todayIso()));
  readonly generatedCount = computed(() => this.history.entries().length);
  readonly recent = computed(() => recentProjects(this.history.entries(), RECENT_LIMIT));
  readonly historyUnavailable = this.history.unavailable;

  recheckApi(): void {
    this.status.recheck();
  }
}
