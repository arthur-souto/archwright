import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Subject,
  catchError,
  map,
  merge,
  of,
  shareReplay,
  startWith,
  switchMap,
  takeUntil,
  timeout,
  timer,
} from 'rxjs';
import type { Observable } from 'rxjs';
import { ApiClient } from './api-client.service';

export type ApiState = 'checking' | 'starting' | 'online' | 'offline';

export const SLOW_AFTER_MS = 3000;
export const GIVE_UP_AFTER_MS = 90_000;

@Injectable({ providedIn: 'root' })
export class ApiStatus {
  private readonly api = inject(ApiClient);
  private readonly stateValue = signal<ApiState>('checking');
  private readonly requests = new Subject<void>();

  readonly state = this.stateValue.asReadonly();
  readonly online = computed(() => this.stateValue() === 'online');
  readonly busy = computed(
    () => this.stateValue() === 'checking' || this.stateValue() === 'starting',
  );

  constructor() {
    this.requests
      .pipe(
        startWith(undefined),
        switchMap(() => this.probe()),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((state) => {
        this.stateValue.set(state);
      });
  }

  recheck(): void {
    this.requests.next();
  }

  private probe(): Observable<ApiState> {
    const result = this.api.health().pipe(
      timeout({ first: GIVE_UP_AFTER_MS }),
      map((): ApiState => 'online'),
      catchError(() => of<ApiState>('offline')),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    return merge(
      of<ApiState>('checking'),
      timer(SLOW_AFTER_MS).pipe(
        map((): ApiState => 'starting'),
        takeUntil(result),
      ),
      result,
    );
  }
}
