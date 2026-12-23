import { DOCUMENT, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SafeStorage {
  private readonly document = inject(DOCUMENT);

  read(key: string): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  write(key: string, value: string): boolean {
    try {
      this.document.defaultView?.localStorage.setItem(key, value);
      return this.document.defaultView !== null;
    } catch {
      return false;
    }
  }

  remove(key: string): boolean {
    try {
      this.document.defaultView?.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
}
