import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { type Observable, catchError, from, map, switchMap, throwError, timer } from 'rxjs';
import { retry } from 'rxjs';
import { API_BASE_URL } from '@core/config/app-config';
import type { GeneratedZip, PreviewResponse, ProjectRequest } from '../domain/api.model';
import { ApiError, failureFrom, filenameFrom, parseBody, retryAfterSeconds } from './api-failure';

export const MAX_BUSY_RETRIES = 3;

@Injectable({ providedIn: 'root' })
export class ProjectApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  preview(request: ProjectRequest): Observable<PreviewResponse> {
    return this.http.post<PreviewResponse>(`${this.baseUrl}/api/projects/preview`, request).pipe(
      retry({ count: MAX_BUSY_RETRIES, delay: (error: unknown) => this.busyDelay(error) }),
      catchError((error: unknown) => this.fail(error)),
    );
  }

  generate(request: ProjectRequest): Observable<GeneratedZip> {
    return this.http
      .post(`${this.baseUrl}/api/projects/generate`, request, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        retry({ count: MAX_BUSY_RETRIES, delay: (error: unknown) => this.busyDelay(error) }),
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

  private busyDelay(error: unknown): Observable<number> {
    if (error instanceof HttpErrorResponse && error.status === 503) {
      return timer(retryAfterSeconds(error.headers.get('Retry-After')) * 1000);
    }

    return throwError(() => error);
  }

  private fail(error: unknown): Observable<never> {
    if (!(error instanceof HttpErrorResponse)) {
      return throwError(() => new ApiError({ kind: 'server' }));
    }

    const retryAfter = error.headers.get('Retry-After');

    if (error.error instanceof Blob) {
      return from(error.error.text()).pipe(
        map((text) => parseBody(text)),
        switchMap((body) =>
          throwError(() => new ApiError(failureFrom(error.status, retryAfter, body))),
        ),
      );
    }

    return throwError(() => new ApiError(failureFrom(error.status, retryAfter, error.error)));
  }
}
