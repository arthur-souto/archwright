import { BreakpointObserver } from '@angular/cdk/layout';
import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { SafeStorage } from '@core/storage/safe-storage.service';

const KEY = 'aw.nav.collapsed';
const MOBILE_QUERY = '(max-width: 48rem)';
const COMPACT_QUERY = '(max-width: 80rem)';

@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly storage = inject(SafeStorage);
  private readonly collapsedState = signal(this.storage.read(KEY) === 'true');
  private readonly mobileOpenState = signal(false);

  readonly mobile = toSignal(
    inject(BreakpointObserver)
      .observe(MOBILE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  readonly compact = toSignal(
    inject(BreakpointObserver)
      .observe(COMPACT_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  readonly collapsed = computed(() => !this.mobile() && this.collapsedState());
  readonly mobileOpen = computed(() => this.mobile() && this.mobileOpenState());

  toggleNav(): void {
    if (this.mobile()) {
      this.mobileOpenState.update((open) => !open);
      return;
    }

    const next = !this.collapsedState();
    this.collapsedState.set(next);
    this.storage.write(KEY, String(next));
  }

  closeMobileNav(): void {
    this.mobileOpenState.set(false);
  }
}
