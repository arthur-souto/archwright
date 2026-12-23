import { Injectable, signal } from '@angular/core';
import type { Tone } from '../badge/badge.component';

export interface Toast {
  readonly id: number;
  readonly tone: Tone;
  readonly message: string;
}

const DEFAULT_DURATION_MS = 5000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toastsState = signal<readonly Toast[]>([]);
  private nextId = 1;

  readonly toasts = this.toastsState.asReadonly();

  show(message: string, tone: Tone = 'info', durationMs = DEFAULT_DURATION_MS): void {
    const id = this.nextId++;

    this.toastsState.update((toasts) => [...toasts, { id, tone, message }]);
    setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  dismiss(id: number): void {
    this.toastsState.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
