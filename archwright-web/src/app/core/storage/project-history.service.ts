import { Injectable, inject, signal } from '@angular/core';
import { HISTORY_LIMIT, type HistoryEntry, parseHistory } from './history-entry.model';
import { SafeStorage } from './safe-storage.service';

const KEY = 'aw.history.v1';

@Injectable({ providedIn: 'root' })
export class ProjectHistory {
  private readonly storage = inject(SafeStorage);
  private readonly entriesState = signal<readonly HistoryEntry[]>([]);
  private readonly unavailableState = signal(false);

  readonly entries = this.entriesState.asReadonly();
  readonly unavailable = this.unavailableState.asReadonly();

  constructor() {
    this.load();
  }

  add(entry: HistoryEntry): void {
    this.persist([entry, ...this.entriesState().filter((item) => item.id !== entry.id)]);
  }

  remove(id: string): void {
    this.persist(this.entriesState().filter((item) => item.id !== id));
  }

  clear(): void {
    this.persist([]);
  }

  private load(): void {
    const parsed = parseHistory(this.storage.read(KEY));

    if (parsed === null) {
      this.unavailableState.set(true);
      this.entriesState.set([]);
      return;
    }

    this.entriesState.set(parsed);
  }

  private persist(entries: readonly HistoryEntry[]): void {
    const limited = entries.slice(0, HISTORY_LIMIT);
    this.entriesState.set(limited);
    this.unavailableState.set(!this.storage.write(KEY, JSON.stringify(limited)));
  }
}
