import { TestBed } from '@angular/core/testing';
import { SafeStorage } from './safe-storage.service';

describe('SafeStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lê, grava e remove', () => {
    const storage = TestBed.inject(SafeStorage);

    expect(storage.read('chave')).toBeNull();
    expect(storage.write('chave', 'valor')).toBe(true);
    expect(storage.read('chave')).toBe('valor');
    expect(storage.remove('chave')).toBe(true);
    expect(storage.read('chave')).toBeNull();
  });

  it('não lança quando o armazenamento está bloqueado', () => {
    const storage = TestBed.inject(SafeStorage);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });

    expect(storage.read('chave')).toBeNull();
    expect(storage.write('chave', 'valor')).toBe(false);
    expect(storage.remove('chave')).toBe(false);
  });
});
