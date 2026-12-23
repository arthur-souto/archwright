import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';
import { type ConfirmData, ConfirmDialogComponent } from './confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  confirm(data: ConfirmData): Observable<boolean> {
    return this.dialog
      .open<boolean, ConfirmData>(ConfirmDialogComponent, {
        data,
        hasBackdrop: true,
        backdropClass: 'aw-dialog-backdrop',
        panelClass: 'aw-dialog-panel',
        autoFocus: false,
        restoreFocus: true,
      })
      .closed.pipe(map((result) => result === true));
  }
}
