import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o aviso e o remove depois do tempo', () => {
    const toasts = TestBed.inject(ToastService);

    toasts.show('API conectada', 'success', 1000);
    expect(toasts.toasts().map((toast) => toast.message)).toEqual(['API conectada']);

    vi.advanceTimersByTime(1000);
    expect(toasts.toasts()).toEqual([]);
  });

  it('dispensa um aviso pelo id sem afetar os outros', () => {
    const toasts = TestBed.inject(ToastService);

    toasts.show('um');
    toasts.show('dois');
    const first = toasts.toasts()[0];
    toasts.dismiss(first?.id ?? -1);

    expect(toasts.toasts().map((toast) => toast.message)).toEqual(['dois']);
  });
});
