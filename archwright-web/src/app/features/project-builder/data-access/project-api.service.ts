import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  type Observable,
  catchError,
  defer,
  finalize,
  from,
  map,
  of,
  retry,
  switchMap,
  throwError,
  timer,
} from 'rxjs';
import { API_BASE_URL } from '@core/config/app-config';
import { Clock } from '@core/time/clock';
import type {
  ApiFailure,
  GeneratedZip,
  PreviewResponse,
  ProjectRequest,
} from '../domain/api.model';
import { ApiError, failureFrom, filenameFrom, parseBody } from './api-failure';

export const MAX_BUSY_RETRIES = 3;
export const STARTING_RETRY_MS = 5000;
export const STARTING_BUDGET_MS = 120_000;

@Injectable({ providedIn: 'root' })
export class ProjectApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly clock = inject(Clock);
  private readonly preparingCount = signal(0);

  readonly preparing = computed(() => this.preparingCount() > 0);

  preview(request: ProjectRequest): Observable<PreviewResponse> {
    return this.withRetries(() =>
      this.http.post<PreviewResponse>(`${this.baseUrl}/api/projects/preview`, request),
    ).pipe(catchError((error: unknown) => this.fail(error)));
  }

  generate(request: ProjectRequest): Observable<GeneratedZip> {
    return this.withRetries(() =>
      this.http.post(`${this.baseUrl}/api/projects/generate`, request, {
        observe: 'response',
        responseType: 'blob',
      }),
    ).pipe(
      map((response) => ({
        blob: response.body ?? new Blob(),
        filename: filenameFrom(
          response.headers.get('Content-Disposition'),
          `${request.artifactId}.zip`,
        ),
      })),
      catchError((error: unknown) => this.fail(error)),
    );
  }

  private withRetries<T>(call: () => Observable<T>): Observable<T> {
    return defer(() => {
      const startedAt = this.clock.now().getTime();
      let busyRetries = 0;
      let counted = false;

      const delay = (error: unknown): Observable<unknown> =>
        this.failureOf(error).pipe(
          switchMap((failure) => {
            if (failure?.kind === 'busy') {
              busyRetries += 1;

              return busyRetries > MAX_BUSY_RETRIES
                ? throwError(() => error)
                : timer(failure.retryAfterSeconds * 1000);
            }

            if (failure?.kind === 'starting') {
              const elapsed = this.clock.now().getTime() - startedAt;

              if (elapsed + STARTING_RETRY_MS > STARTING_BUDGET_MS) {
                return throwError(() => new ApiError({ kind: 'unavailable' }));
              }

              if (!counted) {
                counted = true;
                this.preparingCount.update((count) => count + 1);
              }

              return timer(STARTING_RETRY_MS);
            }

            return throwError(() => error);
          }),
        );

      return call().pipe(
        retry({ delay }),
        finalize(() => {
          if (counted) {
            this.preparingCount.update((count) => count - 1);
          }
        }),
      );
    });
  }

  private failureOf(error: unknown): Observable<ApiFailure | null> {
    if (!(error instanceof HttpErrorResponse)) {
      return of(null);
    }

    const retryAfter = error.headers.get('Retry-After');

    if (error.error instanceof Blob) {
      return from(error.error.text()).pipe(
        map((text) => failureFrom(error.status, retryAfter, parseBody(text))),
      );
    }

    return of(failureFrom(error.status, retryAfter, error.error));
  }

  private fail(error: unknown): Observable<never> {
    if (error instanceof ApiError) {
      return throwError(() => error);
    }

    if (!(error instanceof HttpErrorResponse)) {
      return throwError(() => new ApiError({ kind: 'server' }));
    }

    return this.failureOf(error).pipe(
      switchMap((failure) => throwError(() => new ApiError(failure ?? { kind: 'server' }))),
    );
  }
}
